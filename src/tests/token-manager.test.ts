import { describe, test, expect, vi } from 'vitest'
import { createTokenManager, type RefreshApiPort, type TokenStorePort } from '../../electron/services/auth/token-manager'
import { ApiError } from '../../electron/services/http/api-error'
import type { TokenPair } from '../../shared/validation/schemas/auth'

function makeTokenPair(overrides?: Partial<TokenPair>): TokenPair {
  return {
    accessToken: 'access-1',
    refreshToken: 'refresh-1',
    accessTokenExpiresInSeconds: 3600,
    ...overrides,
  }
}

function createFakeTokenStore(initial: string | null = null) {
  let stored = initial
  const store: TokenStorePort = {
    load: vi.fn(async () => stored),
    save: vi.fn(async (token: string) => {
      stored = token
    }),
    clear: vi.fn(async () => {
      stored = null
    }),
  }
  return { store, getStored: () => stored }
}

function createFakeRefreshApi(...results: Array<TokenPair | ApiError>) {
  let call = 0
  const refresh = vi.fn(async (): Promise<{ tokens: TokenPair }> => {
    const next = results[call]
    call += 1
    if (next instanceof ApiError) throw next
    return { tokens: next }
  })
  const port: RefreshApiPort = { refresh }
  return port
}

describe('token-manager', () => {
  test('dedupes concurrent getAccessToken calls into a single in-flight refresh', async () => {
    // Arrange: token is already in memory but within the early-refresh margin,
    // so both concurrent calls must trigger the *same* refresh, not two.
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair({ accessToken: 'fresh-access' }))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair({ accessToken: 'about-to-expire', accessTokenExpiresInSeconds: 5 }))

    // Act
    const [tokenA, tokenB, tokenC] = await Promise.all([
      tokenManager.getAccessToken(),
      tokenManager.getAccessToken(),
      tokenManager.getAccessToken(),
    ])

    // Assert
    expect(tokenA).toBe('fresh-access')
    expect(tokenB).toBe('fresh-access')
    expect(tokenC).toBe('fresh-access')
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
  })

  test('retries the original call once after a transparent refresh when it receives a 401', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair({ accessToken: 'refreshed-access' }))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair({ accessToken: 'stale-access' }))

    const protectedCall = vi
      .fn<(token: string | null) => Promise<string>>()
      .mockRejectedValueOnce(new ApiError('UNAUTHORIZED', 401, 'Token invalid'))
      .mockResolvedValueOnce('protected-data')

    // Act
    const result = await tokenManager.callAuthenticated(protectedCall)

    // Assert
    expect(result).toBe('protected-data')
    expect(protectedCall).toHaveBeenCalledTimes(2)
    expect(protectedCall).toHaveBeenNthCalledWith(1, 'stale-access')
    expect(protectedCall).toHaveBeenNthCalledWith(2, 'refreshed-access')
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
  })

  test('surfaces the error without a second retry when the retried call fails again', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair({ accessToken: 'refreshed-access' }))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair({ accessToken: 'stale-access' }))

    const stillUnauthorized = new ApiError('UNAUTHORIZED', 401, 'Still invalid')
    const protectedCall = vi
      .fn<(token: string | null) => Promise<string>>()
      .mockRejectedValueOnce(new ApiError('UNAUTHORIZED', 401, 'Token invalid'))
      .mockRejectedValueOnce(stillUnauthorized)

    // Act / Assert
    await expect(tokenManager.callAuthenticated(protectedCall)).rejects.toBe(stillUnauthorized)
    expect(protectedCall).toHaveBeenCalledTimes(2)
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
  })

  test('clears the token and does not retry when the refresh endpoint itself returns 401', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore('stored-refresh-token')
    const refreshApi = createFakeRefreshApi(new ApiError('UNAUTHORIZED', 401, 'Refresh token has expired'))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.restoreSession()

    // Act
    const tokenAfterFailedRefresh = await tokenManager.getAccessToken()

    // Assert
    expect(tokenAfterFailedRefresh).toBeNull()
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
    expect(store.clear).toHaveBeenCalledTimes(1)
    expect(getStored()).toBeNull()

    // Act again — must not loop back into another refresh attempt.
    const tokenAfterLogout = await tokenManager.getAccessToken()
    expect(tokenAfterLogout).toBeNull()
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
  })

  test('preserves the existing refresh token when the API is unreachable instead of logging out', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore('rt-keep-me')
    const refreshApi = createFakeRefreshApi(
      new ApiError('API_UNREACHABLE', 0, 'API is not reachable'),
      makeTokenPair({ accessToken: 'recovered-access' }),
    )
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })

    // Act: first refresh attempt happens while the API is down (restoreSession
    // loads the persisted token and immediately tries to refresh with it).
    const tokenWhileDown = await tokenManager.restoreSession()

    // Assert: refresh failed but the persisted refresh token was NOT cleared.
    expect(tokenWhileDown).toBeNull()
    expect(store.clear).not.toHaveBeenCalled()
    expect(getStored()).toBe('rt-keep-me')

    // Act again — API back up now, should recover using the preserved token.
    const tokenAfterRecovery = await tokenManager.getAccessToken()
    expect(tokenAfterRecovery).toBe('recovered-access')
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(2)
  })

  test('returns the cached access token without refreshing when it is far from expiry', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair({ accessToken: 'long-lived', accessTokenExpiresInSeconds: 3600 }))

    // Act
    const token = await tokenManager.getAccessToken()

    // Assert
    expect(token).toBe('long-lived')
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0)
  })

  test('proactively refreshes when the cached access token is within the early-refresh skew margin', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair({ accessToken: 'proactively-refreshed' }))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    // Expires in 5s — inside the ~30s early-refresh margin.
    await tokenManager.setTokens(makeTokenPair({ accessToken: 'about-to-expire', accessTokenExpiresInSeconds: 5 }))

    // Act
    const token = await tokenManager.getAccessToken()

    // Assert
    expect(token).toBe('proactively-refreshed')
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1)
  })

  test('returns null from restoreSession when there is no persisted refresh token', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })

    // Act
    const token = await tokenManager.restoreSession()

    // Assert
    expect(token).toBeNull()
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0)
  })

  test('persists the rotated refresh token before resolving callers', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore('rt-old')
    const refreshApi = createFakeRefreshApi(makeTokenPair({ refreshToken: 'rt-new', accessToken: 'access-new' }))
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.restoreSession()

    // Act
    const token = await tokenManager.getAccessToken()

    // Assert
    expect(token).toBe('access-new')
    expect(getStored()).toBe('rt-new')
    expect(store.save).toHaveBeenCalledWith('rt-new')
  })

  test('clears in-memory and persisted tokens on explicit logout', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair())

    // Act
    await tokenManager.clear()

    // Assert
    expect(getStored()).toBeNull()
    expect(store.clear).toHaveBeenCalledTimes(1)
    const token = await tokenManager.getAccessToken()
    expect(token).toBeNull()
    expect((refreshApi.refresh as ReturnType<typeof vi.fn>).mock.calls.length).toBe(0)
  })

  test('logout() revokes with the current refresh token, then clears local and persisted state', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair({ refreshToken: 'rt-to-revoke' }))
    const revoke = vi.fn(async () => {})

    // Act
    await tokenManager.logout(revoke)

    // Assert
    expect(revoke).toHaveBeenCalledWith('rt-to-revoke')
    expect(getStored()).toBeNull()
    expect(store.clear).toHaveBeenCalledTimes(1)
    expect(await tokenManager.getAccessToken()).toBeNull()
  })

  test('logout() still clears local state when the revoke callback rejects (e.g. API unreachable)', async () => {
    // Arrange
    const { store, getStored } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    await tokenManager.setTokens(makeTokenPair())
    const revoke = vi.fn(async () => {
      throw new ApiError('API_UNREACHABLE', 0, 'API is not reachable')
    })

    // Act
    await tokenManager.logout(revoke)

    // Assert
    expect(revoke).toHaveBeenCalledTimes(1)
    expect(getStored()).toBeNull()
    expect(store.clear).toHaveBeenCalledTimes(1)
  })

  test('logout() skips the revoke callback and just clears when there is no refresh token', async () => {
    // Arrange
    const { store } = createFakeTokenStore(null)
    const refreshApi = createFakeRefreshApi(makeTokenPair())
    const tokenManager = createTokenManager({ tokenStore: store, refreshApi })
    const revoke = vi.fn(async () => {})

    // Act
    await tokenManager.logout(revoke)

    // Assert
    expect(revoke).not.toHaveBeenCalled()
    expect(store.clear).toHaveBeenCalledTimes(1)
  })
})
