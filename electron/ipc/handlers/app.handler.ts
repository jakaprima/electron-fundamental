import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../channels'
import { getAppVersion, getAppEnv } from '../../lib/env'

export function registerAppHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => {
    return getAppVersion()
  })

  ipcMain.handle(IPC_CHANNELS.APP_GET_ENV, () => {
    return getAppEnv()
  })
}
