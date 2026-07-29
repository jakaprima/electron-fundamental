import { defineConfig } from 'vitest/config'
import path from 'path'

/**
 * Standalone vitest config: the app's vite.config.ts carries vite-plugin-electron
 * (which would spawn electron builds on test startup) and pins Vite 5, while
 * vitest 4 runs on its own bundled Vite — so tests get their own minimal config.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.ts', 'src/tests/**/*.test.tsx'],
    setupFiles: ['src/tests/setup.ts'],
    coverage: {
      provider: 'v8',
      include: [
        'electron/services/**',
        'shared/validation/**',
        'src/application/**',
        'src/core/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@core': path.resolve(__dirname, 'src/core'),
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@application': path.resolve(__dirname, 'src/application'),
      '@presentation': path.resolve(__dirname, 'src/presentation'),
    },
  },
})
