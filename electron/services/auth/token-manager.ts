import { isApiError } from '../http/api-error'
import type { TokenPair } from '../../../shared/validation/schemas/auth'

/**
 * In-memory access token + single-flight refresh, decoupled from Electron so
 * it runs under plain vitest (matches http-client.ts's constraint). The
 * refresh token itself is only ever handed to a TokenStorePort implementation
 * (see token-store.ts, which does the Electron-specific persistence).
 */

/** Refresh proactively once the access token is this close to expiring. */
const EARLY_REFRESH_MARGIN_MS = 30_000

export interface TokenStorePort {
  load(): Promise<string | null>
  save(refreshToken: string): Promise<void>
  clear(): Promise<void>
}

export interface RefreshApiPort {
  refresh(refreshToken: string): Promise<{ tokens: TokenPair }>
}

export interface TokenManager {
  /** Current access token, refreshing first if it's missing/near expiry. */
  getAccessToken(): Promise<string | null>
  /** Store a freshly-issued token pair (e.g. right after login/register). */
  setTokens(tokens: TokenPair): Promise<void>
  /** Load the persisted refresh token and attempt one refresh with it. */
  restoreSession(): Promise<string | null>
  /** Force a refresh after a downstream 401, deduped with any in-flight refresh. */
  handleUnauthorized(): Promise<string | null>
  /** Get a token, call `fn`, and on a 401 refresh once and retry `fn` once. */
  callAuthenticated<T>(fn: (accessToken: string | null) => Promise<T>): Promise<T>
  /** Explicit logout: clear in-memory and persisted state. */
  clear(): Promise<void>
  /**
   * Revoke the current refresh token server-side via `revoke`, then clear
   * local/persisted state regardless of whether the revoke call succeeds —
   * a user must always be able to log out locally even if the API is down.
   */
  logout(revoke: (refreshToken: string) => Promise<void>): Promise<void>
}

interface AccessTokenState {
  readonly token: string
  readonly expiresAtMs: number
}

export function createTokenManager(deps: {
  tokenStore: TokenStorePort
  refreshApi: RefreshApiPort
}): TokenManager {
  let refreshToken: string | null = null
  let accessTokenState: AccessTokenState | null = null
  let inFlightRefresh: Promise<string | null> | null = null

  function needsRefresh(state: AccessTokenState | null): boolean {
    if (!state) return true
    return state.expiresAtMs - Date.now() <= EARLY_REFRESH_MARGIN_MS
  }

  async function clearAll(): Promise<void> {
    refreshToken = null
    accessTokenState = null
    await deps.tokenStore.clear()
  }

  async function performRefresh(): Promise<string | null> {
    const currentRefreshToken = refreshToken
    if (currentRefreshToken === null) return null

    try {
      const { tokens } = await deps.refreshApi.refresh(currentRefreshToken)
      // Persist before resolving callers, per the plan's reuse-detection risk note.
      await deps.tokenStore.save(tokens.refreshToken)
      refreshToken = tokens.refreshToken
      accessTokenState = {
        token: tokens.accessToken,
        expiresAtMs: Date.now() + tokens.accessTokenExpiresInSeconds * 1000,
      }
      return accessTokenState.token
    } catch (error) {
      // API being temporarily down must not log the user out; a genuine
      // rejection from the refresh endpoint itself (e.g. revoked/expired) does.
      if (isApiError(error) && error.code === 'API_UNREACHABLE') {
        return null
      }
      await clearAll()
      return null
    }
  }

  function refreshOnce(): Promise<string | null> {
    if (inFlightRefresh) return inFlightRefresh
    const refreshPromise = performRefresh().finally(() => {
      inFlightRefresh = null
    })
    inFlightRefresh = refreshPromise
    return refreshPromise
  }

  async function getAccessToken(): Promise<string | null> {
    const state = accessTokenState
    if (state !== null && !needsRefresh(state)) {
      return state.token
    }
    if (refreshToken === null) return null
    return refreshOnce()
  }

  async function setTokens(tokens: TokenPair): Promise<void> {
    refreshToken = tokens.refreshToken
    accessTokenState = {
      token: tokens.accessToken,
      expiresAtMs: Date.now() + tokens.accessTokenExpiresInSeconds * 1000,
    }
    await deps.tokenStore.save(tokens.refreshToken)
  }

  async function restoreSession(): Promise<string | null> {
    const stored = await deps.tokenStore.load()
    if (stored === null) return null
    refreshToken = stored
    return refreshOnce()
  }

  async function handleUnauthorized(): Promise<string | null> {
    if (refreshToken === null) return null
    return refreshOnce()
  }

  async function callAuthenticated<T>(fn: (accessToken: string | null) => Promise<T>): Promise<T> {
    const token = await getAccessToken()
    try {
      return await fn(token)
    } catch (error) {
      if (isApiError(error) && error.code === 'UNAUTHORIZED') {
        const refreshedToken = await handleUnauthorized()
        return await fn(refreshedToken)
      }
      throw error
    }
  }

  async function logout(revoke: (token: string) => Promise<void>): Promise<void> {
    const currentRefreshToken = refreshToken
    if (currentRefreshToken !== null) {
      try {
        await revoke(currentRefreshToken)
      } catch {
        // Revoke failures (e.g. API unreachable) must not block a local logout.
      }
    }
    await clearAll()
  }

  return {
    getAccessToken,
    setTokens,
    restoreSession,
    handleUnauthorized,
    callAuthenticated,
    clear: clearAll,
    logout,
  }
}
