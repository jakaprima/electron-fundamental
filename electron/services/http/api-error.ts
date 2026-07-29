import type { ApiErrorCode } from '../../../shared/validation/schemas/api'

/**
 * Error contract for all API failures in the main process.
 * message is always "[CODE] text": Electron IPC serialization keeps only
 * Error.message, so the renderer parses the code back out of that prefix.
 */
export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number
  readonly details?: unknown
  readonly retryAfterSeconds?: number

  constructor(
    code: ApiErrorCode,
    status: number,
    message: string,
    extras?: { details?: unknown; retryAfterSeconds?: number },
  ) {
    super(`[${code}] ${message}`)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = extras?.details
    this.retryAfterSeconds = extras?.retryAfterSeconds
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
