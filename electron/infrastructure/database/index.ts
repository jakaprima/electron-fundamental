import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'

let db: Database.Database | null = null

/**
 * Get the user data path and ensure DB directory exists.
 * Use app.getPath('userData') so DB survives updates and is writable.
 */
function getDbPath(): string {
  const userData = app.getPath('userData')
  return path.join(userData, 'app.db')
}

export function getDatabase(): Database.Database {
  if (!db) {
    db = new Database(getDbPath())
    db.pragma('journal_mode = WAL')
    // Run migrations here, e.g. runMigrations(db)
  }
  return db
}

export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
  }
}
