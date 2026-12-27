/** Marks a recipe nobody in the house has cooked and approved yet. */
export function TrialBadge({ trial }: { trial?: boolean }) {
  if (!trial) return null
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-dashed border-clay px-2 py-0.5 text-[11px] font-bold text-clay"
      title="On trial: not cooked and approved yet"
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M9 3h6" />
        <path d="M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
        <path d="M7.5 15h9" />
      </svg>
      Trial
    </span>
  )
}
