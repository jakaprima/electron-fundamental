import { create } from 'zustand'
import { getElectronAPI } from '@/core/api/client'
import { parseIpcError, toFriendlyMessage } from '@/core/errors/ipc-error'
import type { Meta } from '../../../shared/validation/schemas/api'
import type { CreateTaskPayload, Task, TaskFilters, UpdateTaskPayload } from '../../../shared/validation/schemas/task'

interface TaskState {
  tasks: Task[]
  meta: Meta | null
  filters: TaskFilters
  isLoading: boolean
  isMutating: boolean
  error: string | null
  fetchTasks: (filters?: TaskFilters) => Promise<void>
  createTask: (payload: CreateTaskPayload) => Promise<void>
  updateTask: (id: number, payload: UpdateTaskPayload) => Promise<void>
  deleteTask: (id: number) => Promise<void>
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  meta: null,
  filters: {},
  isLoading: false,
  isMutating: false,
  error: null,

  fetchTasks: async (filters) => {
    const nextFilters = filters ?? get().filters
    set({ isLoading: true, error: null, filters: nextFilters })
    try {
      const { data, meta } = await getElectronAPI().tasksList(nextFilters)
      set({ tasks: [...data], meta: meta ?? null, isLoading: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isLoading: false })
    }
  },

  createTask: async (payload) => {
    set({ isMutating: true, error: null })
    try {
      await getElectronAPI().tasksCreate(payload)
      await get().fetchTasks()
      set({ isMutating: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isMutating: false })
    }
  },

  updateTask: async (id, payload) => {
    set({ isMutating: true, error: null })
    try {
      await getElectronAPI().tasksUpdate(id, payload)
      await get().fetchTasks()
      set({ isMutating: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isMutating: false })
    }
  },

  deleteTask: async (id) => {
    set({ isMutating: true, error: null })
    try {
      await getElectronAPI().tasksDelete(id)
      await get().fetchTasks()
      set({ isMutating: false })
    } catch (e) {
      set({ error: toFriendlyMessage(parseIpcError(e)), isMutating: false })
    }
  },
}))
