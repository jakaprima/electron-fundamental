/**
 * Single source of truth for IPC channel names.
 * Used by main (handlers) and preload (expose).
 */

export const IPC_CHANNELS = {
  APP_GET_VERSION: 'app:get-version',
  APP_GET_ENV: 'app:get-env',
  EXAMPLE_ECHO: 'example:echo',
  API_HEALTH: 'api:health',
  AUTH_REGISTER: 'auth:register',
  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_GET_SESSION: 'auth:get-session',
  TASKS_LIST: 'tasks:list',
  TASKS_CREATE: 'tasks:create',
  TASKS_UPDATE: 'tasks:update',
  TASKS_DELETE: 'tasks:delete',
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]
