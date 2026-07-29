import { ApiErrorCodeSchema, type ApiErrorCode } from '../../../shared/validation/schemas/api'

/**
 * Electron IPC only preserves Error.message across the main→renderer
 * boundary (see electron/services/http/api-error.ts), and some Electron
 * versions wrap it further (e.g. "Error invoking remote method 'x': Error:
 * [CODE] text"). Match the last "[CODE] rest of message" occurrence instead
 * of assuming an exact prefix.
 */
const CODE_PATTERN = /\[([A-Z_]+)\]\s*(.*)$/s

export interface ParsedIpcError {
  code: ApiErrorCode | null
  message: string
}

const FRIENDLY_MESSAGES: Partial<Record<ApiErrorCode, string>> = {
  UNAUTHORIZED: 'Incorrect email or password.',
  VALIDATION_ERROR: 'Please check the information you entered.',
  CONFLICT: 'An account with this email already exists.',
  RATE_LIMITED: 'Too many attempts. Please wait a moment and try again.',
  API_UNREACHABLE: 'Cannot reach the server. Check your connection and try again.',
}

export function parseIpcError(error: unknown): ParsedIpcError {
  const rawMessage = error instanceof Error ? error.message : String(error)
  const match = rawMessage.match(CODE_PATTERN)
  if (!match) return { code: null, message: rawMessage }

  const code = ApiErrorCodeSchema.safeParse(match[1])
  return { code: code.success ? code.data : null, message: match[2].trim() }
}

export function toFriendlyMessage(parsed: ParsedIpcError): string {
  if (parsed.code && FRIENDLY_MESSAGES[parsed.code]) return FRIENDLY_MESSAGES[parsed.code]!
  return parsed.message || 'Something went wrong. Please try again.'
}
