import { DAY_LABELS } from '../data/defaultHousehold'
import { cookNightFromCover } from '../lib/coverage'
import type { DayIndex, MealSlot } from '../types'

interface Props {
  weekStartDay: DayIndex
  slots: MealSlot[]
}

type DayRole = 'cook' | 'reheat' | 'free'

/** Week strip follows this week’s slot coverage — not Settings defaults alone. */
export function WeekStrip({ weekStartDay, slots }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = ((weekStartDay + i) % 7) as DayIndex
    const role = roleForDay(day, weekStartDay, slots)
    return { day, role }
  })

  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map(({ day, role }) => (
        <div
          key={day}
          className={[
            'rounded-lg px-1 py-2 text-center text-[11px] font-semibold',
            role === 'cook'
              ? 'bg-forest text-cream'
              : role === 'reheat'
                ? 'bg-forest/15 text-forest'
                : 'bg-cream-dark/60 text-ink-muted',
          ].join(' ')}
        >
          <div>{DAY_LABELS[day]}</div>
          <div className="mt-0.5 text-[9px] font-medium opacity-80">
            {role === 'cook' ? 'Cook' : role === 'reheat' ? 'Reheat' : 'Free'}
          </div>
        </div>
      ))}
    </div>
  )
}

function roleForDay(
  day: DayIndex,
  weekStartDay: DayIndex,
  slots: MealSlot[],
): DayRole {
  const slot = slots.find((s) => s.coverDays.includes(day))
  if (!slot) return 'free'
  return day === cookNightFromCover(slot.coverDays, weekStartDay) ? 'cook' : 'reheat'
}
