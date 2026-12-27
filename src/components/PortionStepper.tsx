import { MIN_PORTIONS } from '../lib/coverage'

export function PortionStepper({
  portions,
  onChange,
}: {
  portions: number
  onChange: (portions: number) => void
}) {
  const buttonClass =
    'h-8 w-8 rounded-full bg-cream-dark text-lg font-bold disabled:opacity-40'
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={buttonClass}
        disabled={portions <= MIN_PORTIONS}
        onClick={() => onChange(Math.max(MIN_PORTIONS, portions - 1))}
        aria-label="Fewer portions"
      >
        −
      </button>
      <span className="w-8 text-center text-lg font-bold tabular-nums">
        {portions}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(portions + 1)}
        aria-label="More portions"
      >
        +
      </button>
    </div>
  )
}
