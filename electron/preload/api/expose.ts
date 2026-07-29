import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../../ipc/channels'
import type { LoginPayload, RegisterPayload, Session } from '../../../shared/validation/schemas/auth'
import type { CreateTaskPayload, Task, TaskFilters, UpdateTaskPayload } from '../../../shared/validation/schemas/task'
import type { Meta } from '../../../shared/validation/schemas/api'

/**
 * Expose a narrow, typed API to the renderer via contextBridge.
 * One method per IPC operation — no raw ipcRenderer exposed.
 */
export function exposeElectronAPI(): void {
  contextBridge.exposeInMainWorld('electronAPI', {
    getAppVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION) as Promise<string>,
    getAppEnv: () =>
      ipcRenderer.invoke(IPC_CHANNELS.APP_GET_ENV) as Promise<{ NODE_ENV: string }>,
    exampleEcho: (payload: { message: string }) =>
      ipcRenderer.invoke(IPC_CHANNELS.EXAMPLE_ECHO, payload) as Promise<{ echoed: string }>,
    apiHealth: () => ipcRenderer.invoke(IPC_CHANNELS.API_HEALTH) as Promise<{ reachable: boolean }>,
    authRegister: (payload: RegisterPayload) =>
      ipcRenderer.invoke(IPC_CHANNELS.AUTH_REGISTER, payload) as Promise<Session>,
    authLogin: (payload: LoginPayload) =>
      ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN, payload) as Promise<Session>,
    authLogout: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT) as Promise<void>,
    authGetSession: () => ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_SESSION) as Promise<Session>,
    tasksList: (filters?: TaskFilters) =>
      ipcRenderer.invoke(IPC_CHANNELS.TASKS_LIST, filters) as Promise<{ data: Task[]; meta?: Meta }>,
    tasksCreate: (payload: CreateTaskPayload) =>
      ipcRenderer.invoke(IPC_CHANNELS.TASKS_CREATE, payload) as Promise<Task>,
    tasksUpdate: (id: number, payload: UpdateTaskPayload) =>
      ipcRenderer.invoke(IPC_CHANNELS.TASKS_UPDATE, id, payload) as Promise<Task>,
    tasksDelete: (id: number) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_DELETE, id) as Promise<void>,
  })
}
