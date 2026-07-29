import { z } from 'zod'
import { ApiError } from './api-error'
import {
  ApiErrorCodeSchema,
  ErrorEnvelopeSchema,
  successEnvelopeSchema,
  type Meta,
} from '../../../shared/validation/schemas/api'

/**
 * Fetch wrapper for the external electron-api. Knows the response envelope
 * and error mapping, nothing about auth or endpoints. Must not import
 * 'electron' so it runs under vitest without an Electron runtime.
 */

export interface HttpClientOptions {
  baseUrl: string
  timeoutMs: number
}

export interface HttpRequestOptions<T> {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  path: string
  query?: Record<string, string | number | undefined>
  body?: unknown
  accessToken?: string
  dataSchema: z.ZodType<T>
  timeoutMs?: number
}

export interface HttpResult<T> {
  data: T
  meta?: Meta
}

export interface HttpClient {
  request<T>(opts: HttpRequestOptions<T>): Promise<HttpResult<T>>
}

export function createHttpClient(options: HttpClientOptions): HttpClient {
  async function request<T>(opts: HttpRequestOptions<T>): Promise<HttpResult<T>> {
    const url = buildUrl(options.baseUrl, opts.path, opts.query)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? options.timeoutMs)

    let response: Response
    try {
      response = await fetch(url, {
        method: opts.method,
        headers: {
          'Content-Type': 'application/json',
          ...(opts.accessToken !== undefined
            ? { Authorization: `Bearer ${opts.accessToken}` }
            : {}),
        },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: controller.signal,
      })
    } catch {
      throw new ApiError('API_UNREACHABLE', 0, `API is not reachable at ${url}`)
    } finally {
      clearTimeout(timeout)
    }

    return parseResponse(response, opts.dataSchema)
  }

  return { request }
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | undefined>,
): string {
  const url = new URL(path, baseUrl)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

async function parseResponse<T>(response: Response, dataSchema: z.ZodType<T>): Promise<HttpResult<T>> {
  const text = await response.text()
  let json: unknown = null
  if (text.length > 0) {
    try {
      json = JSON.parse(text)
    } catch {
      throw new ApiError('INTERNAL_ERROR', response.status, 'Non-JSON response from API')
    }
  }

  const hasErrorBody =
    typeof json === 'object' && json !== null && (json as { success?: unknown }).success === false
  if (!response.ok || hasErrorBody) {
    throw toApiError(response, json)
  }

  const parsed = successEnvelopeSchema(dataSchema).safeParse(json)
  if (!parsed.success) {
    throw new ApiError('VALIDATION_ERROR', response.status, 'Unexpected response shape from API', {
      details: parsed.error.issues,
    })
  }
  return { data: parsed.data.data as T, meta: parsed.data.meta }
}

function toApiError(response: Response, json: unknown): ApiError {
  const envelope = ErrorEnvelopeSchema.safeParse(json)
  if (!envelope.success) {
    return new ApiError(
      'INTERNAL_ERROR',
      response.status,
      `Unexpected error response (HTTP ${response.status})`,
    )
  }
  const code = ApiErrorCodeSchema.safeParse(envelope.data.error.code)
  return new ApiError(
    code.success ? code.data : 'INTERNAL_ERROR',
    response.status,
    envelope.data.error.message,
    {
      details: envelope.data.error.details,
      retryAfterSeconds: parseRetryAfter(response.headers.get('retry-after')),
    },
  )
}

function parseRetryAfter(header: string | null): number | undefined {
  if (header === null) return undefined
  const seconds = Number.parseInt(header, 10)
  return Number.isNaN(seconds) ? undefined : seconds
}
