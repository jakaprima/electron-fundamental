import { createHttpClient } from '../http/http-client'
import { createApiClient, type ApiClient } from '../http/api-client'
import { createTokenStore } from './token-store'
import { createTokenManager, type TokenManager } from './token-manager'
import { getApiConfig } from '../../lib/env'

/**
 * Main-process singleton wiring: auth.handler.ts and (Phase 4) tasks.handler.ts
 * must share one TokenManager instance, since it holds in-memory access-token
 * state across IPC calls. ApiClient.refresh doesn't need a token manager, but
 * TokenManager.refreshApi needs to call it — built with a "tie the knot"
 * forward reference instead of duplicating the refresh HTTP call.
 */

let apiClient: ApiClient | undefined
let tokenManager: TokenManager | undefined

function init(): void {
  if (apiClient && tokenManager) return

  const http = createHttpClient(toHttpClientOptions(getApiConfig()))
  const tokenStore = createTokenStore()

  let client: ApiClient
  tokenManager = createTokenManager({
    tokenStore,
    refreshApi: { refresh: (refreshToken) => client.refresh(refreshToken) },
  })
  client = createApiClient({ tokenManager, http })
  apiClient = client
}

function toHttpClientOptions(config: { url: string; timeoutMs: number }): { baseUrl: string; timeoutMs: number } {
  return { baseUrl: config.url, timeoutMs: config.timeoutMs }
}

export function getApiClient(): ApiClient {
  init()
  return apiClient!
}

export function getTokenManager(): TokenManager {
  init()
  return tokenManager!
}
