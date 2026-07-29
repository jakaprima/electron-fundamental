import { registerAppHandlers } from './handlers/app.handler'
import { registerExampleHandlers } from './handlers/example.handler'
import { registerApiHandlers } from './handlers/api.handler'
import { registerAuthHandlers } from './handlers/auth.handler'
import { registerTasksHandlers } from './handlers/tasks.handler'

export function registerIpcHandlers(): void {
  registerAppHandlers()
  registerExampleHandlers()
  registerApiHandlers()
  registerAuthHandlers()
  registerTasksHandlers()
}

export { IPC_CHANNELS } from './channels'
