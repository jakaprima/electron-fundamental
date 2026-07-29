/**
 * Renderer env (Vite). Only VITE_* variables are exposed.
 */
export const env = {
  DEV: import.meta.env.DEV,
  PROD: import.meta.env.PROD,
  MODE: import.meta.env.MODE,
  VITE_APP_NAME: import.meta.env.VITE_APP_NAME ?? 'Electron App',
} as const
