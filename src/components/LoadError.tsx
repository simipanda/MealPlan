export function LoadError({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="font-display text-2xl text-clay">Something went wrong</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Your plan and shopping list are safe on this device. ({message})
      </p>
      <button
        type="button"
        onClick={() => window.location.assign(import.meta.env.BASE_URL)}
        className="mt-4 rounded-xl bg-forest px-4 py-3 font-bold text-cream"
      >
        Try again
      </button>
    </div>
  )
}
