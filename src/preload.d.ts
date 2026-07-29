import type { LoginPayload, RegisterPayload, Session } from '../shared/validation/schemas/auth'
import type { CreateTaskPayload, Task, TaskFilters, UpdateTaskPayload } from '../shared/validation/schemas/task'
import type { Meta } from '../shared/validation/schemas/api'

/**
 * Mirrors the API exposed by the preload script via contextBridge.
 * Keep in sync with electron/preload/api/expose.ts
 */
export interface IElectronAPI {
  getAppVersion: () => Promise<string>
  getAppEnv: () => Promise<{ NODE_ENV: string }>
  exampleEcho: (payload: { message: string }) => Promise<{ echoed: string }>
  apiHealth: () => Promise<{ reachable: boolean }>
  authRegister: (payload: RegisterPayload) => Promise<Session>
  authLogin: (payload: LoginPayload) => Promise<Session>
  authLogout: () => Promise<void>
  authGetSession: () => Promise<Session>
  tasksList: (filters?: TaskFilters) => Promise<{ data: Task[]; meta?: Meta }>
  tasksCreate: (payload: CreateTaskPayload) => Promise<Task>
  tasksUpdate: (id: number, payload: UpdateTaskPayload) => Promise<Task>
  tasksDelete: (id: number) => Promise<void>
}

declare global {
  interface Window {
    electronAPI: IElectronAPI
  }
}

export {}
