"use strict";
const electron = require("electron");
const IPC_CHANNELS = {
  APP_GET_VERSION: "app:get-version",
  APP_GET_ENV: "app:get-env",
  EXAMPLE_ECHO: "example:echo",
  API_HEALTH: "api:health",
  AUTH_REGISTER: "auth:register",
  AUTH_LOGIN: "auth:login",
  AUTH_LOGOUT: "auth:logout",
  AUTH_GET_SESSION: "auth:get-session",
  TASKS_LIST: "tasks:list",
  TASKS_CREATE: "tasks:create",
  TASKS_UPDATE: "tasks:update",
  TASKS_DELETE: "tasks:delete"
};
function exposeElectronAPI() {
  electron.contextBridge.exposeInMainWorld("electronAPI", {
    getAppVersion: () => electron.ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
    getAppEnv: () => electron.ipcRenderer.invoke(IPC_CHANNELS.APP_GET_ENV),
    exampleEcho: (payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.EXAMPLE_ECHO, payload),
    apiHealth: () => electron.ipcRenderer.invoke(IPC_CHANNELS.API_HEALTH),
    authRegister: (payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_REGISTER, payload),
    authLogin: (payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGIN, payload),
    authLogout: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOGOUT),
    authGetSession: () => electron.ipcRenderer.invoke(IPC_CHANNELS.AUTH_GET_SESSION),
    tasksList: (filters) => electron.ipcRenderer.invoke(IPC_CHANNELS.TASKS_LIST, filters),
    tasksCreate: (payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.TASKS_CREATE, payload),
    tasksUpdate: (id, payload) => electron.ipcRenderer.invoke(IPC_CHANNELS.TASKS_UPDATE, id, payload),
    tasksDelete: (id) => electron.ipcRenderer.invoke(IPC_CHANNELS.TASKS_DELETE, id)
  });
}
exposeElectronAPI();
