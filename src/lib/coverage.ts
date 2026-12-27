import type { CookId, DayIndex, MealSlot } from '../types'
import { DAY_LABELS } from '../data/defaultHousehold'

/** Fewest portions this house cooks. */
export const MIN_PORTIONS = 2

/** Evenings covered ≈ portions ÷ people eating each evening. */
export function dayCountFromPortions(
  portions: number,
  peoplePerMeal: number,
): number {
  const people = Math.max(1, peoplePerMeal)
  return Math.max(1, Math.round(portions / people))
}

export function portionsFromDayCount(
  dayCount: number,
  peoplePerMeal: number,
): number {
  const people = Math.max(1, peoplePerMeal)
  return Math.max(MIN_PORTIONS, Math.max(1, dayCount) * people)
}

export function weekRank(day: DayIndex, weekStartDay: DayIndex): number {
  return (day - weekStartDay + 7) % 7
}

/** First evening of the week no meal covers yet. */
export function firstFreeDay(
  taken: DayIndex[],
  weekStartDay: DayIndex,
): DayIndex | null {
  return sortByWeek([0, 1, 2, 3, 4, 5, 6], weekStartDay).find(
    (day) => !taken.includes(day),
  ) ?? null
}

/** Days in the order the household's week runs. */
export function sortByWeek(days: DayIndex[], weekStartDay: DayIndex): DayIndex[] {
  return [...days].sort((a, b) => weekRank(a, weekStartDay) - weekRank(b, weekStartDay))
}

/** Cook night = earliest covered evening in the household week. */
export function cookNightFromCover(
  coverDays: DayIndex[],
  weekStartDay: DayIndex,
): DayIndex {
  if (coverDays.length === 0) return weekStartDay
  return coverDays.reduce((best, d) =>
    weekRank(d, weekStartDay) < weekRank(best, weekStartDay) ? d : best,
  )
}

/**
 * Coverage from portions: keep cook night, take that many consecutive free
 * evenings. Does not change the portion number (1 portion → 1 evening).
 * Stops before a day owned by another meal, and at the end of the week: wrapping
 * round would make the first day of the week look like the cook night.
 */
export function coverDaysForPortions(
  cookDay: DayIndex,
  portions: number,
  peoplePerMeal: number,
  weekStartDay: DayIndex,
  blocked: ReadonlySet<DayIndex> = new Set(),
): DayIndex[] {
  const want = dayCountFromPortions(portions, peoplePerMeal)
  const days: DayIndex[] = []
  const daysLeft = 7 - weekRank(cookDay, weekStartDay)
  for (let i = 0; i < daysLeft && days.length < want; i++) {
    const day = ((cookDay + i) % 7) as DayIndex
    if (blocked.has(day)) {
      if (days.length === 0) continue
      break
    }
    days.push(day)
  }
  return days.length > 0 ? days : [cookDay]
}

export function syncSlotFromPortions(
  cookDay: DayIndex,
  portions: number,
  peoplePerMeal: number,
  weekStartDay: DayIndex,
  blocked: ReadonlySet<DayIndex> = new Set(),
): { portions: number; coverDays: DayIndex[] } {
  const nextPortions = Math.max(MIN_PORTIONS, portions)
  return {
    portions: nextPortions,
    coverDays: coverDaysForPortions(
      cookDay,
      nextPortions,
      peoplePerMeal,
      weekStartDay,
      blocked,
    ),
  }
}

export function syncSlotFromCoverDays(
  coverDays: DayIndex[],
  peoplePerMeal: number,
): { portions: number; coverDays: DayIndex[] } {
  const next =
    coverDays.length > 0
      ? ([...coverDays].sort((a, b) => a - b) as DayIndex[])
      : ([0] as DayIndex[])
  return {
    coverDays: next,
    portions: portionsFromDayCount(next.length, peoplePerMeal),
  }
}

export function overlapWarning(
  slots: MealSlot[],
  nameOf: (id: CookId) => string,
): string | null {
  const seen = new Map<DayIndex, CookId>()
  for (const slot of slots) {
    for (const day of slot.coverDays) {
      const prior = seen.get(day)
      if (prior && prior !== slot.cookId) {
        return `${DAY_LABELS[day]} is covered by both ${nameOf(prior)} and ${nameOf(slot.cookId)}. Each evening can only belong to one meal.`
      }
      seen.set(day, slot.cookId)
    }
  }
  return null
}
