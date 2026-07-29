import { ipcMain } from 'electron'
import { z } from 'zod'
import { IPC_CHANNELS } from '../channels'
import { getApiClient } from '../../services/auth/runtime'
import { parsePayload } from './parse-payload'
import {
  CreateTaskPayloadSchema,
  TaskFiltersSchema,
  UpdateTaskPayloadSchema,
  type Task,
} from '../../../shared/validation/schemas/task'
import type { Meta } from '../../../shared/validation/schemas/api'

const TaskIdSchema = z.number().int().positive()

export function registerTasksHandlers(): void {
  ipcMain.handle(
    IPC_CHANNELS.TASKS_LIST,
    async (_event, filters?: unknown): Promise<{ data: Task[]; meta?: Meta }> => {
      const parsed = filters === undefined ? undefined : parsePayload(TaskFiltersSchema, filters)
      return getApiClient().listTasks(parsed)
    },
  )

  ipcMain.handle(IPC_CHANNELS.TASKS_CREATE, async (_event, payload: unknown): Promise<Task> => {
    const parsed = parsePayload(CreateTaskPayloadSchema, payload)
    return getApiClient().createTask(parsed)
  })

  ipcMain.handle(IPC_CHANNELS.TASKS_UPDATE, async (_event, id: unknown, payload: unknown): Promise<Task> => {
    const parsedId = parsePayload(TaskIdSchema, id)
    const parsedPayload = parsePayload(UpdateTaskPayloadSchema, payload)
    return getApiClient().updateTask(parsedId, parsedPayload)
  })

  ipcMain.handle(IPC_CHANNELS.TASKS_DELETE, async (_event, id: unknown): Promise<void> => {
    const parsedId = parsePayload(TaskIdSchema, id)
    await getApiClient().deleteTask(parsedId)
  })
}
