import { create } from 'zustand'
import { getElectronAPI } from '@/core/api/client'
import { parseIpcError, toFriendlyMessage } from '@/core/errors/ipc-error'
import {
  SessionSchema,
  type LoginPayload,
  type PublicUser,
  type RegisterPayload,
  type SessionStatus,
} from '../../../shared/validation/schemas/auth'

interface AuthState {
  status: SessionStatus
  user: PublicUser | null
  error: string | null
  isSubmitting: boolean
  checkSession: () => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  login: (payload: LoginPayload) => Promise<void>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  error: null,
  isSubmitting: false,

  checkSession: async () => {
    set({ status: 'loading', error: null })
    try {
      const raw = await getElectronAPI().authGetSession()
      const session = SessionSchema.parse(raw)
      set({ status: session.status, user: session.user, error: null })
    } catch (e) {
      set({ status: 'unauthenticated', user: null, error: toFriendlyMessage(parseIpcError(e)) })
    }
  },

  register: async (payload) => {
    set({ isSubmitting: true, error: null })
    try {
      const raw = await getElectronAPI().authRegister(payload)
      const session = SessionSchema.parse(raw)
      set({ status: session.status, user: session.user, error: null, isSubmitting: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isSubmitting: false })
    }
  },

  login: async (payload) => {
    set({ isSubmitting: true, error: null })
    try {
      const raw = await getElectronAPI().authLogin(payload)
      const session = SessionSchema.parse(raw)
      set({ status: session.status, user: session.user, error: null, isSubmitting: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isSubmitting: false })
    }
  },

  logout: async () => {
    set({ isSubmitting: true })
    try {
      await getElectronAPI().authLogout()
    } catch {
      // Local session always clears regardless of the server-side result.
    }
    set({ status: 'unauthenticated', user: null, error: null, isSubmitting: false })
  },
}))
