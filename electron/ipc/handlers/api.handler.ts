import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../channels'
import { createHttpClient } from '../../services/http/http-client'
import { getApiConfig } from '../../lib/env'
import { HealthDataSchema, type HealthCheckResult } from '../../../shared/validation/schemas/api'

/** Short timeout so an offline API flips the banner quickly instead of hanging. */
const HEALTH_TIMEOUT_MS = 3000

export function registerApiHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.API_HEALTH, async (): Promise<HealthCheckResult> => {
    const { url } = getApiConfig()
    const http = createHttpClient({ baseUrl: url, timeoutMs: HEALTH_TIMEOUT_MS })
    try {
      await http.request({ method: 'GET', path: '/health', dataSchema: HealthDataSchema })
      return { reachable: true }
    } catch {
      return { reachable: false }
    }
  })
}
