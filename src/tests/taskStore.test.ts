import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import type { Task } from '../../shared/validation/schemas/task'
import type { Meta } from '../../shared/validation/schemas/api'

function makeTask(overrides?: Partial<Task>): Task {
  return {
    id: 1,
    title: 'Write report',
    description: null,
    status: 'PENDING',
    priority: 'MEDIUM',
    dueDate: null,
    userId: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeMeta(overrides?: Partial<Meta>): Meta {
  return { page: 1, limit: 20, total: 1, totalPages: 1, ...overrides }
}

function makeElectronApiStub() {
  return {
    getAppVersion: vi.fn(),
    getAppEnv: vi.fn(),
    exampleEcho: vi.fn(),
    apiHealth: vi.fn(),
    authRegister: vi.fn(),
    authLogin: vi.fn(),
    authLogout: vi.fn(),
    authGetSession: vi.fn(),
    tasksList: vi.fn(),
    tasksCreate: vi.fn(),
    tasksUpdate: vi.fn(),
    tasksDelete: vi.fn(),
  }
}

let electronAPI: ReturnType<typeof makeElectronApiStub>

beforeEach(() => {
  electronAPI = makeElectronApiStub()
  vi.stubGlobal('window', { electronAPI })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function importStore() {
  const mod = await import('../application/stores/taskStore')
  return mod.useTaskStore
}

describe('taskStore', () => {
  test('starts with an empty task list, no error, not loading', async () => {
    const useTaskStore = await importStore()
    const state = useTaskStore.getState()
    expect(state.tasks).toEqual([])
    expect(state.meta).toBeNull()
    expect(state.isLoading).toBe(false)
    expect(state.error).toBeNull()
  })

  test('fetchTasks populates tasks and meta on success', async () => {
    const useTaskStore = await importStore()
    const tasks = [makeTask(), makeTask({ id: 2, title: 'Second task' })]
    electronAPI.tasksList.mockResolvedValue({ data: tasks, meta: makeMeta({ total: 2 }) })

    await useTaskStore.getState().fetchTasks()

    const state = useTaskStore.getState()
    expect(state.tasks).toEqual(tasks)
    expect(state.meta).toEqual(makeMeta({ total: 2 }))
    expect(state.error).toBeNull()
    expect(state.isLoading).toBe(false)
  })

  test('isLoading is true while fetchTasks is in flight', async () => {
    const useTaskStore = await importStore()
    let resolveList!: (result: { data: Task[]; meta?: Meta }) => void
    electronAPI.tasksList.mockReturnValue(
      new Promise((resolve) => {
        resolveList = resolve
      }),
    )

    const pending = useTaskStore.getState().fetchTasks()
    expect(useTaskStore.getState().isLoading).toBe(true)

    resolveList({ data: [], meta: makeMeta({ total: 0 }) })
    await pending

    expect(useTaskStore.getState().isLoading).toBe(false)
  })

  test('fetchTasks surfaces a friendly error and clears isLoading when the IPC call rejects', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksList.mockRejectedValue(new Error('[API_UNREACHABLE] API is not reachable'))

    await useTaskStore.getState().fetchTasks()

    const state = useTaskStore.getState()
    expect(state.tasks).toEqual([])
    expect(state.error).toBe('Cannot reach the server. Check your connection and try again.')
    expect(state.isLoading).toBe(false)
  })

  test('fetchTasks passes filters through to the IPC call and stores them', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksList.mockResolvedValue({ data: [], meta: makeMeta({ total: 0 }) })

    await useTaskStore.getState().fetchTasks({ status: 'COMPLETED', search: 'report' })

    expect(electronAPI.tasksList).toHaveBeenCalledWith({ status: 'COMPLETED', search: 'report' })
    expect(useTaskStore.getState().filters).toEqual({ status: 'COMPLETED', search: 'report' })
  })

  test('createTask calls the IPC create then refetches the list with current filters', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksList
      .mockResolvedValueOnce({ data: [], meta: makeMeta({ total: 0 }) })
      .mockResolvedValueOnce({ data: [makeTask()], meta: makeMeta({ total: 1 }) })
    electronAPI.tasksCreate.mockResolvedValue(makeTask())

    await useTaskStore.getState().fetchTasks({ status: 'PENDING' })
    await useTaskStore.getState().createTask({ title: 'Write report' })

    expect(electronAPI.tasksCreate).toHaveBeenCalledWith({ title: 'Write report' })
    expect(electronAPI.tasksList).toHaveBeenCalledTimes(2)
    expect(electronAPI.tasksList).toHaveBeenLastCalledWith({ status: 'PENDING' })
    expect(useTaskStore.getState().tasks).toEqual([makeTask()])
    expect(useTaskStore.getState().isMutating).toBe(false)
  })

  test('createTask surfaces a friendly error and does not refetch on failure', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksCreate.mockRejectedValue(new Error('[VALIDATION_ERROR] Title is required'))

    await useTaskStore.getState().createTask({ title: '' })

    expect(electronAPI.tasksList).not.toHaveBeenCalled()
    const state = useTaskStore.getState()
    expect(state.error).toBe('Please check the information you entered.')
    expect(state.isMutating).toBe(false)
  })

  test('updateTask calls the IPC update then refetches the list', async () => {
    const useTaskStore = await importStore()
    const updated = makeTask({ status: 'COMPLETED' })
    electronAPI.tasksList.mockResolvedValue({ data: [updated], meta: makeMeta() })
    electronAPI.tasksUpdate.mockResolvedValue(updated)

    await useTaskStore.getState().updateTask(1, { status: 'COMPLETED' })

    expect(electronAPI.tasksUpdate).toHaveBeenCalledWith(1, { status: 'COMPLETED' })
    expect(electronAPI.tasksList).toHaveBeenCalledTimes(1)
    expect(useTaskStore.getState().tasks).toEqual([updated])
  })

  test('deleteTask calls the IPC delete then refetches the list', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksList.mockResolvedValue({ data: [], meta: makeMeta({ total: 0 }) })
    electronAPI.tasksDelete.mockResolvedValue(undefined)

    await useTaskStore.getState().deleteTask(1)

    expect(electronAPI.tasksDelete).toHaveBeenCalledWith(1)
    expect(electronAPI.tasksList).toHaveBeenCalledTimes(1)
    expect(useTaskStore.getState().tasks).toEqual([])
  })

  test('deleteTask surfaces a friendly error and does not refetch on failure', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksDelete.mockRejectedValue(new Error('[UNAUTHORIZED] Invalid credentials'))

    await useTaskStore.getState().deleteTask(1)

    expect(electronAPI.tasksList).not.toHaveBeenCalled()
    expect(useTaskStore.getState().error).toBe('Incorrect email or password.')
  })

  test('fetchTasks does not mutate the previous tasks array in place', async () => {
    const useTaskStore = await importStore()
    electronAPI.tasksList.mockResolvedValueOnce({ data: [makeTask()], meta: makeMeta({ total: 1 }) })
    await useTaskStore.getState().fetchTasks()
    const firstTasks = useTaskStore.getState().tasks

    electronAPI.tasksList.mockResolvedValueOnce({
      data: [makeTask(), makeTask({ id: 2 })],
      meta: makeMeta({ total: 2 }),
    })
    await useTaskStore.getState().fetchTasks()

    expect(useTaskStore.getState().tasks).not.toBe(firstTasks)
    expect(firstTasks).toEqual([makeTask()])
    expect(useTaskStore.getState().tasks).toHaveLength(2)
  })
})
