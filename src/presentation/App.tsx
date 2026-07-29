import { useEffect } from 'react'
import { useAppStore } from '@/application/stores/appStore'
import { useApiStatusStore } from '@/application/stores/apiStatusStore'
import { useAuthStore } from '@/application/stores/authStore'
import { ApiStatusBanner } from '@/presentation/components/ApiStatusBanner'
import { AuthForm } from '@/presentation/components/AuthForm'
import { TaskList } from '@/presentation/components/TaskList'

function App() {
  const { version, env, error, fetchVersion, fetchEnv } = useAppStore()
  const checkApi = useApiStatusStore((s) => s.check)
  const { status, user, checkSession, logout } = useAuthStore()

  useEffect(() => {
    fetchVersion()
    fetchEnv()
    void checkApi()
    void checkSession()
  }, [fetchVersion, fetchEnv, checkApi, checkSession])

  return (
    <div style={{ padding: 24, fontFamily: 'system-ui' }}>
      <ApiStatusBanner />
      <h1>Electron + React + Zustand + Zod</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p><strong>App version (from main):</strong> {version ?? '…'}</p>
      <p><strong>NODE_ENV (from main):</strong> {env?.NODE_ENV ?? '…'}</p>

      {status === 'loading' && <p>Loading session…</p>}
      {status === 'unauthenticated' && <AuthForm />}
      {status === 'authenticated' && (
        <div>
          <p>Signed in as {user?.email}</p>
          <button onClick={() => void logout()}>Log out</button>
          <TaskList />
        </div>
      )}
    </div>
  )
}

export default App
