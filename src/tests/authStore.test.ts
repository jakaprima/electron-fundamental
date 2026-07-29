import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import type { PublicUser, Session } from '../../shared/validation/schemas/auth'

function makeUser(overrides?: Partial<PublicUser>): PublicUser {
  return {
    id: 1,
    email: 'jane@example.com',
    name: 'Jane',
    role: 'USER',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeElectronApiStub() {
  return {
    getAppVersion: vi.fn(),
    getAppEnv: vi.fn(),
    exampleEcho: vi.fn(),
    apiHealth: vi.fn(),
    authRegister: vi.fn(),
    authLogin: vi.fn(),
    authLogout: vi.fn(),
    authGetSession: vi.fn(),
  }
}

let electronAPI: ReturnType<typeof makeElectronApiStub>

beforeEach(() => {
  electronAPI = makeElectronApiStub()
  vi.stubGlobal('window', { electronAPI })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function importStore() {
  const mod = await import('../application/stores/authStore')
  return mod.useAuthStore
}

describe('authStore', () => {
  test('starts in loading status with no user', async () => {
    const useAuthStore = await importStore()
    const state = useAuthStore.getState()
    expect(state.status).toBe('loading')
    expect(state.user).toBeNull()
    expect(state.error).toBeNull()
  })

  test('checkSession sets authenticated status and user on success', async () => {
    const useAuthStore = await importStore()
    const user = makeUser()
    electronAPI.authGetSession.mockResolvedValue({ status: 'authenticated', user } satisfies Session)

    await useAuthStore.getState().checkSession()

    const state = useAuthStore.getState()
    expect(state.status).toBe('authenticated')
    expect(state.user).toEqual(user)
    expect(state.error).toBeNull()
  })

  test('checkSession sets unauthenticated status when there is no session', async () => {
    const useAuthStore = await importStore()
    electronAPI.authGetSession.mockResolvedValue({ status: 'unauthenticated', user: null } satisfies Session)

    await useAuthStore.getState().checkSession()

    const state = useAuthStore.getState()
    expect(state.status).toBe('unauthenticated')
    expect(state.user).toBeNull()
  })

  test('checkSession falls back to unauthenticated with a friendly error when the IPC call rejects', async () => {
    const useAuthStore = await importStore()
    electronAPI.authGetSession.mockRejectedValue(new Error('[API_UNREACHABLE] API is not reachable'))

    await useAuthStore.getState().checkSession()

    const state = useAuthStore.getState()
    expect(state.status).toBe('unauthenticated')
    expect(state.user).toBeNull()
    expect(state.error).toBe('Cannot reach the server. Check your connection and try again.')
  })

  test('login sets authenticated status and user on success', async () => {
    const useAuthStore = await importStore()
    const user = makeUser({ email: 'login@example.com' })
    electronAPI.authLogin.mockResolvedValue({ status: 'authenticated', user } satisfies Session)

    await useAuthStore.getState().login({ email: 'login@example.com', password: 'secret123' })

    const state = useAuthStore.getState()
    expect(state.status).toBe('authenticated')
    expect(state.user).toEqual(user)
    expect(state.error).toBeNull()
    expect(state.isSubmitting).toBe(false)
  })

  test('login surfaces a friendly error and clears isSubmitting without changing status on failure', async () => {
    const useAuthStore = await importStore()
    electronAPI.authGetSession.mockResolvedValue({ status: 'unauthenticated', user: null } satisfies Session)
    await useAuthStore.getState().checkSession()
    electronAPI.authLogin.mockRejectedValue(new Error('[UNAUTHORIZED] Invalid credentials'))

    await useAuthStore.getState().login({ email: 'bad@example.com', password: 'wrong' })

    const state = useAuthStore.getState()
    expect(state.status).toBe('unauthenticated')
    expect(state.user).toBeNull()
    expect(state.error).toBe('Incorrect email or password.')
    expect(state.isSubmitting).toBe(false)
  })

  test('isSubmitting is true while login is in flight', async () => {
    const useAuthStore = await importStore()
    let resolveLogin!: (session: Session) => void
    electronAPI.authLogin.mockReturnValue(
      new Promise<Session>((resolve) => {
        resolveLogin = resolve
      }),
    )

    const pending = useAuthStore.getState().login({ email: 'a@b.com', password: 'secret123' })
    expect(useAuthStore.getState().isSubmitting).toBe(true)

    resolveLogin({ status: 'authenticated', user: makeUser() })
    await pending

    expect(useAuthStore.getState().isSubmitting).toBe(false)
  })

  test('register sets authenticated status and user on success', async () => {
    const useAuthStore = await importStore()
    const user = makeUser({ email: 'new@example.com' })
    electronAPI.authRegister.mockResolvedValue({ status: 'authenticated', user } satisfies Session)

    await useAuthStore.getState().register({ email: 'new@example.com', password: 'secret123' })

    const state = useAuthStore.getState()
    expect(state.status).toBe('authenticated')
    expect(state.user).toEqual(user)
    expect(state.error).toBeNull()
  })

  test('register surfaces a friendly error on conflict (existing account)', async () => {
    const useAuthStore = await importStore()
    electronAPI.authGetSession.mockResolvedValue({ status: 'unauthenticated', user: null } satisfies Session)
    await useAuthStore.getState().checkSession()
    electronAPI.authRegister.mockRejectedValue(new Error('[CONFLICT] Email already registered'))

    await useAuthStore.getState().register({ email: 'dup@example.com', password: 'secret123' })

    const state = useAuthStore.getState()
    expect(state.error).toBe('An account with this email already exists.')
    expect(state.status).toBe('unauthenticated')
  })

  test('logout clears user and sets unauthenticated even if the IPC call rejects', async () => {
    const useAuthStore = await importStore()
    electronAPI.authGetSession.mockResolvedValue({
      status: 'authenticated',
      user: makeUser(),
    } satisfies Session)
    await useAuthStore.getState().checkSession()
    expect(useAuthStore.getState().status).toBe('authenticated')

    electronAPI.authLogout.mockRejectedValue(new Error('[API_UNREACHABLE] API is not reachable'))
    await useAuthStore.getState().logout()

    const state = useAuthStore.getState()
    expect(state.status).toBe('unauthenticated')
    expect(state.user).toBeNull()
    expect(state.error).toBeNull()
  })
})
