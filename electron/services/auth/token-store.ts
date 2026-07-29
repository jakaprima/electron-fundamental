import { app, safeStorage } from 'electron'
import fs from 'fs'
import path from 'path'
import type { TokenStorePort } from './token-manager'

/**
 * Persists the refresh token at `userData/session.bin`, encrypted via
 * safeStorage when available. Falls back to a clearly-prefixed plaintext
 * format (with a one-time warning) when the OS has no credential store
 * (e.g. Linux without a keyring). A decrypt failure is always treated as
 * "no session" — this file must never throw, or the app would crash on
 * startup for a user with a corrupted session file.
 *
 * Imports 'electron' on purpose (safeStorage, app.getPath) — unlike
 * token-manager.ts, this piece only ever runs in the main process, so it is
 * not covered by the plain-vitest unit tests. The userData path is an
 * injectable argument so it *could* be stubbed if a test is added later.
 */

const SESSION_FILE_NAME = 'session.bin'
const PLAINTEXT_PREFIX = 'plaintext:'

let hasWarnedAboutPlaintextFallback = false

export function createTokenStore(userDataPath: string = app.getPath('userData')): TokenStorePort {
  const filePath = path.join(userDataPath, SESSION_FILE_NAME)

  async function load(): Promise<string | null> {
    let raw: Buffer
    try {
      raw = await fs.promises.readFile(filePath)
    } catch {
      return null
    }

    try {
      const asPlaintext = raw.toString('utf8')
      if (asPlaintext.startsWith(PLAINTEXT_PREFIX)) {
        return asPlaintext.slice(PLAINTEXT_PREFIX.length)
      }
      if (!safeStorage.isEncryptionAvailable()) return null
      return safeStorage.decryptString(raw)
    } catch {
      return null
    }
  }

  async function save(refreshToken: string): Promise<void> {
    await fs.promises.mkdir(userDataPath, { recursive: true })
    if (safeStorage.isEncryptionAvailable()) {
      await fs.promises.writeFile(filePath, safeStorage.encryptString(refreshToken))
      return
    }
    warnPlaintextFallbackOnce()
    await fs.promises.writeFile(filePath, `${PLAINTEXT_PREFIX}${refreshToken}`, 'utf8')
  }

  async function clear(): Promise<void> {
    try {
      await fs.promises.unlink(filePath)
    } catch {
      // Already absent — clearing a non-existent session is a no-op.
    }
  }

  return { load, save, clear }
}

function warnPlaintextFallbackOnce(): void {
  if (hasWarnedAboutPlaintextFallback) return
  hasWarnedAboutPlaintextFallback = true
  console.warn(
    '[token-store] safeStorage encryption is unavailable on this system; ' +
      'the session refresh token will be persisted in a plaintext-prefixed file.',
  )
}
