import { create } from 'zustand'
import { getElectronAPI } from '@/core/api/client'
import { HealthCheckResultSchema } from '../../../shared/validation/schemas/api'

interface ApiStatusState {
  /** null = not checked yet, then true/false from api:health. */
  reachable: boolean | null
  checking: boolean
  check: () => Promise<void>
}

export const useApiStatusStore = create<ApiStatusState>((set, get) => ({
  reachable: null,
  checking: false,

  check: async () => {
    if (get().checking) return
    set({ checking: true })
    try {
      const raw = await getElectronAPI().apiHealth()
      const result = HealthCheckResultSchema.parse(raw)
      set({ reachable: result.reachable, checking: false })
    } catch {
      set({ reachable: false, checking: false })
    }
  },
}))
