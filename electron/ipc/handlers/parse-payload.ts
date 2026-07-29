import { z } from 'zod'
import { ApiError } from '../../services/http/api-error'

/** Validates untyped IPC payload against a zod schema; throws the same shape as an API validation error. */
export function parsePayload<T>(schema: z.ZodType<T>, payload: unknown): T {
  const result = schema.safeParse(payload)
  if (!result.success) {
    throw new ApiError('VALIDATION_ERROR', 400, 'Invalid request', { details: result.error.issues })
  }
  return result.data
}
