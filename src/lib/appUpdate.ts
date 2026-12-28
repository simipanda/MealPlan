/**
 * Phones keep the app open for days. Look for a new version whenever it is
 * reopened, and switch to it once the app is out of sight, never mid-tap.
 */
export function keepAppUpToDate(): void {
  const worker = navigator.serviceWorker
  if (!worker) return

  // The first ever visit gains a worker too, but is already the latest version
  let hadWorker = Boolean(worker.controller)
  let updateReady = false

  const reloadIfHidden = () => {
    if (updateReady && document.visibilityState === 'hidden') {
      updateReady = false
      window.location.reload()
    }
  }

  worker.addEventListener('controllerchange', () => {
    updateReady = hadWorker
    hadWorker = true
    reloadIfHidden()
  })

  document.addEventListener('visibilitychange', () => {
    reloadIfHidden()
    if (document.visibilityState === 'visible') {
      // Offline is fine: it tries again next time
      worker
        .getRegistration()
        .then((registration) => registration?.update())
        .catch(() => {})
    }
  })
}
