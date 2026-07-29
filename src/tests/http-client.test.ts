import { describe, test, expect, vi, afterEach } from 'vitest'
import { z } from 'zod'
import { createHttpClient } from '../../electron/services/http/http-client'
import { isApiError } from '../../electron/services/http/api-error'

const BASE_URL = 'http://127.0.0.1:4317'
const StatusSchema = z.object({ status: z.string() })

function jsonResponse(
  body: unknown,
  init?: { status?: number; headers?: Record<string, string> },
): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
}

function makeClient(timeoutMs = 1000) {
  return createHttpClient({ baseUrl: BASE_URL, timeoutMs })
}

async function expectApiError(promise: Promise<unknown>) {
  try {
    await promise
  } catch (error) {
    expect(isApiError(error)).toBe(true)
    if (isApiError(error)) return error
    throw error
  }
  throw new Error('Expected the request to throw an ApiError')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('http-client', () => {
  test('returns parsed data when the API responds with a success envelope', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { status: 'ok' } })))

    // Act
    const result = await makeClient().request({ method: 'GET', path: '/health', dataSchema: StatusSchema })

    // Assert
    expect(result.data.status).toBe('ok')
    expect(result.meta).toBeUndefined()
  })

  test('returns meta when the success envelope is paginated', async () => {
    // Arrange
    const body = {
      success: true,
      data: [{ status: 'ok' }],
      meta: { page: 2, limit: 10, total: 25, totalPages: 3 },
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(body)))

    // Act
    const result = await makeClient().request({
      method: 'GET',
      path: '/api/v1/tasks',
      dataSchema: z.array(StatusSchema),
    })

    // Assert
    expect(result.meta?.totalPages).toBe(3)
  })

  test('throws ApiError with the server code when the API responds with an error envelope', async () => {
    // Arrange
    const body = { success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(body, { status: 404 })))

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'GET', path: '/api/v1/tasks/99', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('NOT_FOUND')
    expect(error?.status).toBe(404)
    expect(error?.message).toMatch(/^\[NOT_FOUND\] /)
  })

  test('extracts retryAfterSeconds when the API responds 429 with a Retry-After header', async () => {
    // Arrange
    const body = { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse(body, { status: 429, headers: { 'Retry-After': '42' } })),
    )

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'POST', path: '/api/v1/auth/login', body: {}, dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('RATE_LIMITED')
    expect(error?.retryAfterSeconds).toBe(42)
  })

  test('maps unknown error codes to INTERNAL_ERROR when the server sends an unrecognized code', async () => {
    // Arrange
    const body = { success: false, error: { code: 'TEAPOT', message: 'I am a teapot' } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(body, { status: 500 })))

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'GET', path: '/health', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('INTERNAL_ERROR')
  })

  test('throws API_UNREACHABLE when fetch rejects with a network error', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'GET', path: '/health', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('API_UNREACHABLE')
    expect(error?.status).toBe(0)
  })

  test('throws API_UNREACHABLE when the request exceeds the timeout', async () => {
    // Arrange
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(new DOMException('The operation was aborted', 'AbortError')),
            )
          }),
      ),
    )

    // Act
    const error = await expectApiError(
      makeClient(20).request({ method: 'GET', path: '/health', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('API_UNREACHABLE')
  })

  test('throws VALIDATION_ERROR when the success data does not match the expected schema', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { status: 123 } })))

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'GET', path: '/health', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('VALIDATION_ERROR')
  })

  test('throws INTERNAL_ERROR when the API returns a non-JSON body', async () => {
    // Arrange
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>oops</html>', { status: 500 })))

    // Act
    const error = await expectApiError(
      makeClient().request({ method: 'GET', path: '/health', dataSchema: StatusSchema }),
    )

    // Assert
    expect(error?.code).toBe('INTERNAL_ERROR')
  })

  test('sends the Authorization header when an access token is provided', async () => {
    // Arrange
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { status: 'ok' } }))
    vi.stubGlobal('fetch', fetchMock)

    // Act
    await makeClient().request({
      method: 'GET',
      path: '/api/v1/auth/me',
      accessToken: 'test-access-token',
      dataSchema: StatusSchema,
    })

    // Assert
    const [, init] = fetchMock.mock.calls[0]
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-access-token')
  })

  test('serializes query params and skips undefined values', async () => {
    // Arrange
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true, data: [] }))
    vi.stubGlobal('fetch', fetchMock)

    // Act
    await makeClient().request({
      method: 'GET',
      path: '/api/v1/tasks',
      query: { page: 1, search: 'milk', status: undefined },
      dataSchema: z.array(StatusSchema),
    })

    // Assert
    const [url] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('page=1')
    expect(String(url)).toContain('search=milk')
    expect(String(url)).not.toContain('status')
  })
})
