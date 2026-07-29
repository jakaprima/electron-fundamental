import { z } from 'zod'

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_VERSION: z.string().optional(),
  API_URL: z.string().url().default('http://127.0.0.1:4317'),
  API_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
})

let env: z.infer<typeof EnvSchema> | null = null

export function loadEnv(): z.infer<typeof EnvSchema> {
  if (env) return env
  const raw = {
    NODE_ENV: process.env.NODE_ENV ?? 'development',
    APP_VERSION: process.env.npm_package_version ?? process.env.APP_VERSION,
    API_URL: process.env.API_URL,
    API_TIMEOUT_MS: process.env.API_TIMEOUT_MS,
  }
  env = EnvSchema.parse(raw)
  return env
}

export function getAppVersion(): string {
  const e = loadEnv()
  return e.APP_VERSION ?? '0.0.0'
}

export function getAppEnv(): { NODE_ENV: string } {
  const e = loadEnv()
  return { NODE_ENV: e.NODE_ENV }
}

export function getApiConfig(): { url: string; timeoutMs: number } {
  const e = loadEnv()
  return { url: e.API_URL, timeoutMs: e.API_TIMEOUT_MS }
}
