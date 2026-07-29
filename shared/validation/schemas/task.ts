import { z } from 'zod'

/**
 * Task schemas duplicated (minimally) from the sibling electron-api's own
 * zod schemas/types (src/modules/task). Kept small on purpose: only the
 * fields this app actually reads or sends.
 */

export const TaskStatusSchema = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
export type TaskStatus = z.infer<typeof TaskStatusSchema>

export const TaskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
export type TaskPriority = z.infer<typeof TaskPrioritySchema>

export const TaskSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  description: z.string().nullable(),
  status: TaskStatusSchema,
  priority: TaskPrioritySchema,
  dueDate: z.string().nullable(),
  userId: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type Task = z.infer<typeof TaskSchema>

export const TaskListSchema = z.array(TaskSchema)

/** Request body for POST /tasks. */
export const CreateTaskPayloadSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().max(1000).optional().nullable(),
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  dueDate: z.string().optional().nullable(),
})
export type CreateTaskPayload = z.infer<typeof CreateTaskPayloadSchema>

/** Request body for PATCH /tasks/:id. */
export const UpdateTaskPayloadSchema = CreateTaskPayloadSchema.partial()
export type UpdateTaskPayload = z.infer<typeof UpdateTaskPayloadSchema>

/** Query params for GET /tasks. */
export const TaskFiltersSchema = z.object({
  status: TaskStatusSchema.optional(),
  priority: TaskPrioritySchema.optional(),
  search: z.string().max(200).optional(),
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(100).optional(),
})
export type TaskFilters = z.infer<typeof TaskFiltersSchema>
