import { useEffect, useState } from 'react'
import { useTaskStore } from '@/application/stores/taskStore'
import { TaskForm } from '@/presentation/components/TaskForm'
import type { Task, TaskPriority, TaskStatus } from '../../../shared/validation/schemas/task'

const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
const DEFAULT_LIMIT = 10

export function TaskList() {
  const { tasks, meta, filters, isLoading, isMutating, error, fetchTasks, deleteTask } = useTaskStore()
  const [search, setSearch] = useState(filters.search ?? '')
  const [editing, setEditing] = useState<Task | null>(null)

  useEffect(() => {
    void fetchTasks({ ...filters, page: filters.page ?? 1, limit: filters.limit ?? DEFAULT_LIMIT })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyFilter(next: Partial<typeof filters>) {
    void fetchTasks({ ...filters, ...next, page: 1 })
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    applyFilter({ search: search.trim() === '' ? undefined : search.trim() })
  }

  function goToPage(page: number) {
    void fetchTasks({ ...filters, page })
  }

  const page = filters.page ?? 1
  const totalPages = meta?.totalPages ?? 1

  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <h2>Tasks</h2>

        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            placeholder="Search title/description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={filters.status ?? ''}
            onChange={(e) => applyFilter({ status: e.target.value === '' ? undefined : (e.target.value as TaskStatus) })}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filters.priority ?? ''}
            onChange={(e) => applyFilter({ priority: e.target.value === '' ? undefined : (e.target.value as TaskPriority) })}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <button type="submit">Search</button>
        </form>

        {error && <p style={{ color: 'red' }}>{error}</p>}
        {isLoading ? (
          <p>Loading tasks…</p>
        ) : tasks.length === 0 ? (
          <p>No tasks found.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Title</th>
                <th style={{ textAlign: 'left' }}>Status</th>
                <th style={{ textAlign: 'left' }}>Priority</th>
                <th style={{ textAlign: 'left' }}>Due</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.title}</td>
                  <td>{t.status}</td>
                  <td>{t.priority}</td>
                  <td>{t.dueDate?.slice(0, 10) ?? '—'}</td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => setEditing(t)}>Edit</button>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => void deleteTask(t.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
          <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>Next</button>
        </div>
      </div>

      <TaskForm task={editing} onDone={() => setEditing(null)} />
    </div>
  )
}
