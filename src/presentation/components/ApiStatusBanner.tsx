import { useEffect } from 'react'
import { useApiStatusStore } from '@/application/stores/apiStatusStore'

/** Poll only while unreachable — no idle polling when the API is healthy. */
const POLL_INTERVAL_MS = 15_000

export function ApiStatusBanner() {
  const { reachable, checking, check } = useApiStatusStore()

  useEffect(() => {
    if (reachable !== false) return
    const id = setInterval(() => {
      void check()
    }, POLL_INTERVAL_MS)
    return () => clearInterval(id)
  }, [reachable, check])

  if (reachable !== false) return null

  return (
    <div
      style={{
        background: '#7f1d1d',
        color: 'white',
        padding: '8px 16px',
        display: 'flex',
        gap: 12,
        alignItems: 'center',
      }}
    >
      <span>
        API unreachable — start electron-api (<code>npm run dev</code> in ../electron-api)
      </span>
      <button onClick={() => void check()} disabled={checking}>
        {checking ? 'Checking…' : 'Retry'}
      </button>
    </div>
  )
}
