import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../channels'
import { z } from 'zod'

const EchoSchema = z.object({ message: z.string().max(1000) })

export function registerExampleHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.EXAMPLE_ECHO, (_event, payload: unknown) => {
    const parsed = EchoSchema.safeParse(payload)
    if (!parsed.success) {
      throw new Error('Invalid payload: ' + parsed.error.message)
    }
    return { echoed: parsed.data.message }
  })
}
