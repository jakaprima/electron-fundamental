import { z } from 'zod'

/**
 * Shared schemas for the external electron-api response envelope.
 * Used in main (http-client validates API responses) and renderer
 * (stores validate IPC responses).
 */

/** Server error codes, plus API_UNREACHABLE which only the client produces. */
export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'INVALID_JSON',
  'INTERNAL_ERROR',
  'API_UNREACHABLE',
] as const

export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES)
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>

export const MetaSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
})
export type Meta = z.infer<typeof MetaSchema>

export const ErrorEnvelopeSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>

export function successEnvelopeSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: MetaSchema.optional(),
  })
}

export const HealthDataSchema = z.object({ status: z.string() })

/** Renderer-facing result of the api:health IPC call. */
export const HealthCheckResultSchema = z.object({ reachable: z.boolean() })
export type HealthCheckResult = z.infer<typeof HealthCheckResultSchema>
