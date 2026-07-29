import { z } from 'zod'

/**
 * Auth schemas duplicated (minimally) from the sibling electron-api's own
 * zod schemas/types (src/modules/auth, src/modules/user). Kept small on
 * purpose: only the fields this app actually reads or sends.
 */

export const UserRoleSchema = z.enum(['USER', 'MANAGER', 'ADMIN'])
export type UserRole = z.infer<typeof UserRoleSchema>

export const RegisterPayloadSchema = z.object({
  email: z.string().trim().email(),
  // 72-byte cap matches the API's bcrypt input limit.
  password: z.string().min(8).max(72),
  name: z.string().trim().min(1).max(100).optional(),
})
export type RegisterPayload = z.infer<typeof RegisterPayloadSchema>

export const LoginPayloadSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
})
export type LoginPayload = z.infer<typeof LoginPayloadSchema>

/** Renderer-facing user shape — never carries a password hash or tokens. */
export const PublicUserSchema = z.object({
  id: z.number().int(),
  email: z.string().email(),
  name: z.string().nullable(),
  role: UserRoleSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type PublicUser = z.infer<typeof PublicUserSchema>

export const TokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  accessTokenExpiresInSeconds: z.number().int().positive(),
})
export type TokenPair = z.infer<typeof TokenPairSchema>

/** Response shape of POST /auth/register and POST /auth/login. */
export const AuthResultSchema = z.object({
  user: PublicUserSchema,
  tokens: TokenPairSchema,
})
export type AuthResult = z.infer<typeof AuthResultSchema>

/** Response shape of POST /auth/refresh — no user, only rotated tokens. */
export const RefreshResultSchema = z.object({
  tokens: TokenPairSchema,
})
export type RefreshResult = z.infer<typeof RefreshResultSchema>

/**
 * Renderer-facing session shape. Tokens never cross IPC — only status and
 * the public user (or null) are ever exposed outside the main process.
 */
export const SessionStatusSchema = z.enum(['authenticated', 'unauthenticated', 'loading'])
export type SessionStatus = z.infer<typeof SessionStatusSchema>

export const SessionSchema = z.object({
  status: SessionStatusSchema,
  user: PublicUserSchema.nullable(),
})
export type Session = z.infer<typeof SessionSchema>
