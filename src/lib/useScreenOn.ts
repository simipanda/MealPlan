import { useEffect, useState } from 'react'

/** Keep the screen lit while this page is open. Returns whether it worked. */
export function useScreenOn(): boolean {
  const [on, setOn] = useState(false)

  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let closed = false

    // The phone drops the lock whenever the app is hidden, so ask again
    async function request() {
      if (document.visibilityState !== 'visible' || !navigator.wakeLock) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (closed) {
          void next.release()
          return
        }
        lock = next
        setOn(true)
        next.addEventListener('release', () => {
          if (!closed && lock === next) setOn(false)
        })
      } catch {
        // Refused, for example in battery saver
        setOn(false)
      }
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      closed = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])

  return on
}
