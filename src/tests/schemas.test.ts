import { describe, test, expect } from 'vitest'
import { z } from 'zod'
import {
  ApiErrorCodeSchema,
  ErrorEnvelopeSchema,
  HealthDataSchema,
  MetaSchema,
  successEnvelopeSchema,
} from '../../shared/validation/schemas/api'
import { TaskListSchema, TaskSchema } from '../../shared/validation/schemas/task'

describe('api envelope schemas', () => {
  test('parses a success envelope with data and meta when both match', () => {
    // Arrange
    const TaskListSchema = z.array(z.object({ id: z.number(), title: z.string() }))
    const fixture = {
      success: true,
      data: [{ id: 1, title: 'Write tests' }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    }

    // Act
    const result = successEnvelopeSchema(TaskListSchema).safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.data[0].title).toBe('Write tests')
      expect(result.data.meta?.total).toBe(1)
    }
  })

  test('parses a success envelope without meta when meta is absent', () => {
    // Arrange
    const fixture = { success: true, data: { status: 'ok' } }

    // Act
    const result = successEnvelopeSchema(HealthDataSchema).safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.meta).toBeUndefined()
    }
  })

  test('rejects a success envelope when data does not match the schema', () => {
    // Arrange
    const fixture = { success: true, data: { status: 123 } }

    // Act
    const result = successEnvelopeSchema(HealthDataSchema).safeParse(fixture)

    // Assert
    expect(result.success).toBe(false)
  })

  test('parses an error envelope when code and message are present', () => {
    // Arrange
    const fixture = {
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' },
    }

    // Act
    const result = ErrorEnvelopeSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.error.code).toBe('UNAUTHORIZED')
    }
  })

  test('parses error envelope details when validation issues are attached', () => {
    // Arrange
    const fixture = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request',
        details: [{ path: 'email', message: 'Invalid email' }],
      },
    }

    // Act
    const result = ErrorEnvelopeSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
  })

  test('rejects an error envelope when error.message is missing', () => {
    // Arrange
    const fixture = { success: false, error: { code: 'NOT_FOUND' } }

    // Act
    const result = ErrorEnvelopeSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(false)
  })

  test('rejects unknown codes when validated against the error-code enum', () => {
    // Act
    const known = ApiErrorCodeSchema.safeParse('RATE_LIMITED')
    const unknown = ApiErrorCodeSchema.safeParse('SOMETHING_ELSE')

    // Assert
    expect(known.success).toBe(true)
    expect(unknown.success).toBe(false)
  })

  test('rejects meta when counts are not integers', () => {
    // Arrange
    const fixture = { page: 1.5, limit: 20, total: 1, totalPages: 1 }

    // Act
    const result = MetaSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(false)
  })
})

describe('task schemas', () => {
  test('parses a task with all fields present', () => {
    // Arrange
    const fixture = {
      id: 1,
      title: 'Write tests',
      description: 'Cover the task schema',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      dueDate: '2026-07-20T00:00:00.000Z',
      userId: 42,
      createdAt: '2026-07-14T00:00:00.000Z',
      updatedAt: '2026-07-14T00:00:00.000Z',
    }

    // Act
    const result = TaskSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
  })

  test('parses a task when description and dueDate are null', () => {
    // Arrange
    const fixture = {
      id: 2,
      title: 'No due date',
      description: null,
      status: 'PENDING',
      priority: 'MEDIUM',
      dueDate: null,
      userId: 42,
      createdAt: '2026-07-14T00:00:00.000Z',
      updatedAt: '2026-07-14T00:00:00.000Z',
    }

    // Act
    const result = TaskSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
  })

  test('rejects a task with an unknown status', () => {
    // Arrange
    const fixture = {
      id: 3,
      title: 'Bad status',
      description: null,
      status: 'DONE',
      priority: 'LOW',
      dueDate: null,
      userId: 42,
      createdAt: '2026-07-14T00:00:00.000Z',
      updatedAt: '2026-07-14T00:00:00.000Z',
    }

    // Act
    const result = TaskSchema.safeParse(fixture)

    // Assert
    expect(result.success).toBe(false)
  })

  test('parses a success envelope wrapping a paginated task list', () => {
    // Arrange
    const fixture = {
      success: true,
      data: [
        {
          id: 1,
          title: 'Write tests',
          description: null,
          status: 'PENDING',
          priority: 'MEDIUM',
          dueDate: null,
          userId: 42,
          createdAt: '2026-07-14T00:00:00.000Z',
          updatedAt: '2026-07-14T00:00:00.000Z',
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    }

    // Act
    const result = successEnvelopeSchema(TaskListSchema).safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.data[0].title).toBe('Write tests')
    }
  })

  test('parses a success envelope with null data, matching the DELETE /tasks/:id response', () => {
    // Arrange
    const fixture = { success: true, data: null }

    // Act
    const result = successEnvelopeSchema(z.null()).safeParse(fixture)

    // Assert
    expect(result.success).toBe(true)
  })
})
