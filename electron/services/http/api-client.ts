import { z } from 'zod'
import { createHttpClient, type HttpClient, type HttpRequestOptions, type HttpResult } from './http-client'
import { getApiConfig } from '../../lib/env'
import type { TokenManager } from '../auth/token-manager'
import {
  AuthResultSchema,
  PublicUserSchema,
  RefreshResultSchema,
  type AuthResult,
  type LoginPayload,
  type PublicUser,
  type RefreshResult,
  type RegisterPayload,
} from '../../../shared/validation/schemas/auth'
import {
  TaskListSchema,
  TaskSchema,
  type CreateTaskPayload,
  type Task,
  type TaskFilters,
  type UpdateTaskPayload,
} from '../../../shared/validation/schemas/task'

/**
 * Typed endpoints for the electron-api auth surface, plus the one
 * "authenticated call" wrapper every future module (tasks CRUD in Phase 4,
 * etc.) should call into: get the current access token from token-manager,
 * make the call, and on a 401 refresh once and retry the call once.
 */

export type AuthenticatedRequest = <T>(
  opts: Omit<HttpRequestOptions<T>, 'accessToken'>,
) => Promise<HttpResult<T>>

/** Builds the reusable 401-refresh-retry-once wrapper around a plain http client. */
export function createAuthenticatedRequest(http: HttpClient, tokenManager: TokenManager): AuthenticatedRequest {
  return function authenticatedRequest<T>(opts: Omit<HttpRequestOptions<T>, 'accessToken'>) {
    return tokenManager.callAuthenticated((accessToken) =>
      http.request<T>({ ...opts, accessToken: accessToken ?? undefined }),
    )
  }
}

function toHttpClientOptions(config: { url: string; timeoutMs: number }): { baseUrl: string; timeoutMs: number } {
  return { baseUrl: config.url, timeoutMs: config.timeoutMs }
}

export interface ApiClient {
  register(payload: RegisterPayload): Promise<AuthResult>
  login(payload: LoginPayload): Promise<AuthResult>
  refresh(refreshToken: string): Promise<RefreshResult>
  logout(refreshToken: string): Promise<void>
  me(): Promise<PublicUser>
  listTasks(filters?: TaskFilters): Promise<HttpResult<Task[]>>
  createTask(payload: CreateTaskPayload): Promise<Task>
  updateTask(id: number, payload: UpdateTaskPayload): Promise<Task>
  deleteTask(id: number): Promise<void>
}

export function createApiClient(deps: { tokenManager: TokenManager; http?: HttpClient }): ApiClient {
  const http = deps.http ?? createHttpClient(toHttpClientOptions(getApiConfig()))
  const authenticatedRequest = createAuthenticatedRequest(http, deps.tokenManager)

  async function register(payload: RegisterPayload): Promise<AuthResult> {
    const { data } = await http.request({
      method: 'POST',
      path: '/api/v1/auth/register',
      body: payload,
      dataSchema: AuthResultSchema,
    })
    return data
  }

  async function login(payload: LoginPayload): Promise<AuthResult> {
    const { data } = await http.request({
      method: 'POST',
      path: '/api/v1/auth/login',
      body: payload,
      dataSchema: AuthResultSchema,
    })
    return data
  }

  async function refresh(refreshToken: string): Promise<RefreshResult> {
    const { data } = await http.request({
      method: 'POST',
      path: '/api/v1/auth/refresh',
      body: { refreshToken },
      dataSchema: RefreshResultSchema,
    })
    return data
  }

  async function logout(refreshToken: string): Promise<void> {
    await authenticatedRequest({
      method: 'POST',
      path: '/api/v1/auth/logout',
      body: { refreshToken },
      dataSchema: z.null(),
    })
  }

  async function me(): Promise<PublicUser> {
    const { data } = await authenticatedRequest({
      method: 'GET',
      path: '/api/v1/auth/me',
      dataSchema: PublicUserSchema,
    })
    return data
  }

  async function listTasks(filters?: TaskFilters): Promise<HttpResult<Task[]>> {
    return authenticatedRequest({
      method: 'GET',
      path: '/api/v1/tasks',
      query: filters,
      dataSchema: TaskListSchema,
    })
  }

  async function createTask(payload: CreateTaskPayload): Promise<Task> {
    const { data } = await authenticatedRequest({
      method: 'POST',
      path: '/api/v1/tasks',
      body: payload,
      dataSchema: TaskSchema,
    })
    return data
  }

  async function updateTask(id: number, payload: UpdateTaskPayload): Promise<Task> {
    const { data } = await authenticatedRequest({
      method: 'PATCH',
      path: `/api/v1/tasks/${id}`,
      body: payload,
      dataSchema: TaskSchema,
    })
    return data
  }

  async function deleteTask(id: number): Promise<void> {
    await authenticatedRequest({
      method: 'DELETE',
      path: `/api/v1/tasks/${id}`,
      dataSchema: z.null(),
    })
  }

  return { register, login, refresh, logout, me, listTasks, createTask, updateTask, deleteTask }
}
