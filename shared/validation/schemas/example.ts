import { z } from 'zod'

/**
 * Shared Zod schemas: use in main for IPC validation and in renderer for API response validation.
 */
export const EchoPayloadSchema = z.object({
  message: z.string().max(1000),
})

export const EchoResponseSchema = z.object({
  echoed: z.string(),
})

export type EchoPayload = z.infer<typeof EchoPayloadSchema>
export type EchoResponse = z.infer<typeof EchoResponseSchema>
