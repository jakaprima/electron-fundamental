/**
 * Typed IPC client. All renderer code should use this (or stores that use this)
 * instead of accessing window.electronAPI directly, so we can mock in tests.
 */
export function getElectronAPI(): Window['electronAPI'] {
  if (typeof window === 'undefined' || !window.electronAPI) {
    throw new Error('electronAPI is not available (not running in Electron?)')
  }
  return window.electronAPI
}
