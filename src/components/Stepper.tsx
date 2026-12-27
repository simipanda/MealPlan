/** Plus and minus buttons for a small whole number. */
export function Stepper({
  value,
  onChange,
  label,
  min,
  max = 99,
}: {
  value: number
  onChange: (value: number) => void
  /** What is being counted, for screen readers. */
  label: string
  min: number
  max?: number
}) {
  const buttonClass =
    'h-10 w-10 rounded-full bg-cream-dark text-lg font-bold disabled:opacity-40'
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button
        type="button"
        className={buttonClass}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label={`Fewer ${label}`}
      >
        −
      </button>
      <span className="w-8 text-center text-lg font-bold tabular-nums">
        {value}
      </span>
      <button
        type="button"
        className={buttonClass}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label={`More ${label}`}
      >
        +
      </button>
    </div>
  )
}
