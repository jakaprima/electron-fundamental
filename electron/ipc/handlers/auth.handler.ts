import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../channels'
import { getApiClient, getTokenManager } from '../../services/auth/runtime'
import { LoginPayloadSchema, RegisterPayloadSchema, type Session } from '../../../shared/validation/schemas/auth'
import { parsePayload } from './parse-payload'

export function registerAuthHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.AUTH_REGISTER, async (_event, payload: unknown): Promise<Session> => {
    const parsed = parsePayload(RegisterPayloadSchema, payload)
    const { user, tokens } = await getApiClient().register(parsed)
    await getTokenManager().setTokens(tokens)
    return { status: 'authenticated', user }
  })

  ipcMain.handle(IPC_CHANNELS.AUTH_LOGIN, async (_event, payload: unknown): Promise<Session> => {
    const parsed = parsePayload(LoginPayloadSchema, payload)
    const { user, tokens } = await getApiClient().login(parsed)
    await getTokenManager().setTokens(tokens)
    return { status: 'authenticated', user }
  })

  ipcMain.handle(IPC_CHANNELS.AUTH_LOGOUT, async (): Promise<void> => {
    await getTokenManager().logout((refreshToken) => getApiClient().logout(refreshToken))
  })

  ipcMain.handle(IPC_CHANNELS.AUTH_GET_SESSION, async (): Promise<Session> => {
    const accessToken = await getTokenManager().restoreSession()
    if (accessToken === null) return { status: 'unauthenticated', user: null }
    try {
      const user = await getApiClient().me()
      return { status: 'authenticated', user }
    } catch {
      return { status: 'unauthenticated', user: null }
    }
  })
}
