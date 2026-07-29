import { create } from 'zustand'
import { getElectronAPI } from '@/core/api/client'
import { z } from 'zod'

const AppEnvSchema = z.object({ NODE_ENV: z.string() })

interface AppState {
  version: string | null
  env: { NODE_ENV: string } | null
  error: string | null
  fetchVersion: () => Promise<void>
  fetchEnv: () => Promise<void>
}

export const useAppStore = create<AppState>((set) => ({
  version: null,
  env: null,
  error: null,

  fetchVersion: async () => {
    try {
      const api = getElectronAPI()
      const version = await api.getAppVersion()
      set({ version, error: null })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Unknown error' })
    }
  },

  fetchEnv: async () => {
    try {
      const api = getElectronAPI()
      const raw = await api.getAppEnv()
      const env = AppEnvSchema.parse(raw)
      set({ env, error: null })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Unknown error' })
    }
  },
}))
