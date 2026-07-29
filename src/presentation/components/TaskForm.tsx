import { useEffect, useState, type FormEvent } from 'react'
import { useTaskStore } from '@/application/stores/taskStore'
import type { Task, TaskPriority, TaskStatus } from '../../../shared/validation/schemas/task'

const STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
const PRIORITIES: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

interface TaskFormProps {
  task?: Task | null
  onDone?: () => void
}

export function TaskForm({ task, onDone }: TaskFormProps) {
  const { createTask, updateTask, isMutating, error } = useTaskStore()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('PENDING')
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
  const [dueDate, setDueDate] = useState('')

  useEffect(() => {
    setTitle(task?.title ?? '')
    setDescription(task?.description ?? '')
    setStatus(task?.status ?? 'PENDING')
    setPriority(task?.priority ?? 'MEDIUM')
    setDueDate(task?.dueDate?.slice(0, 10) ?? '')
  }, [task])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = {
      title,
      description: description.trim() === '' ? null : description,
      status,
      priority,
      dueDate: dueDate.trim() === '' ? null : new Date(dueDate).toISOString(),
    }
    if (task) {
      await updateTask(task.id, payload)
    } else {
      await createTask(payload)
      setTitle('')
      setDescription('')
      setStatus('PENDING')
      setPriority('MEDIUM')
      setDueDate('')
    }
    onDone?.()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360 }}>
      <h3>{task ? `Edit task #${task.id}` : 'New task'}</h3>
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
      />
      <label>
        Status
        <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Priority
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        Due date
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      {error && <p style={{ color: 'red', margin: 0 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={isMutating}>
          {isMutating ? 'Saving…' : task ? 'Save changes' : 'Add task'}
        </button>
        {task && onDone && (
          <button type="button" onClick={onDone}>Cancel</button>
        )}
      </div>
    </form>
  )
}
