import type {
  DayIndex,
  Household,
  MealSlot,
  PlanHistoryEntry,
  WeekPlan,
} from '../types'
import { weekRank } from './coverage'

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000
const HISTORY_WEEKS = 52

function formatDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfWeek(date: Date, weekStartDay: DayIndex): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diff = (d.getDay() - weekStartDay + 7) % 7
  d.setDate(d.getDate() - diff)
  return d
}

export function weekIdFor(date: Date, weekStartDay: DayIndex): string {
  return formatDate(startOfWeek(date, weekStartDay))
}

function slotSortKey(slot: MealSlot, weekStartDay: DayIndex): number {
  if (slot.coverDays.length === 0) return 99
  return Math.min(...slot.coverDays.map((d) => weekRank(d, weekStartDay)))
}

/** Meal 1 = earliest coverage in the week. */
export function orderedSlots(
  slots: MealSlot[],
  household: Household,
): MealSlot[] {
  return [...slots].sort(
    (a, b) =>
      slotSortKey(a, household.weekStartDay) -
      slotSortKey(b, household.weekStartDay),
  )
}

export function createEmptyWeekPlan(
  household: Household,
  weekId = weekIdFor(new Date(), household.weekStartDay),
): WeekPlan {
  const templates =
    household.mealTemplates.length > 0
      ? household.mealTemplates
      : [
          {
            id: 'meal-1',
            cookId: 'cook1' as const,
            coverDays: [0] as DayIndex[],
            portions: 2,
          },
        ]

  const slots: MealSlot[] = templates.map((t) => ({
    id: t.id,
    cookId: t.cookId,
    recipeId: null,
    locked: false,
    portions: t.portions,
    coverDays: [...t.coverDays],
  }))

  return { weekId, slots }
}

export function newMealSlotId(): string {
  return `meal-${crypto.randomUUID().slice(0, 8)}`
}

function weekDate(weekId: string): Date {
  return new Date(`${weekId}T12:00:00`)
}

function weekAfter(weekId: string): string {
  const date = weekDate(weekId)
  date.setDate(date.getDate() + 7)
  return formatDate(date)
}

/** A plan for a week that has finished. One made early for next week is not. */
export function isPastWeek(
  plan: WeekPlan,
  weekStartDay: DayIndex,
  now = new Date(),
): boolean {
  return plan.weekId < weekIdFor(now, weekStartDay)
}

/** Planned ahead with "start next week". */
export function startsInFuture(plan: WeekPlan, now = new Date()): boolean {
  return plan.weekId > formatDate(now)
}

/** Fresh plan for the week after this one, or for today's if that is later. */
export function planAfter(
  plan: WeekPlan,
  household: Household,
  now = new Date(),
): WeekPlan {
  const current = weekIdFor(now, household.weekStartDay)
  const next = weekAfter(plan.weekId)
  return createEmptyWeekPlan(household, next > current ? next : current)
}

/** Same place in the week when the week starts on another day. */
export function moveDays(
  days: DayIndex[],
  from: DayIndex,
  to: DayIndex,
): DayIndex[] {
  return days.map((day) => ((day - from + to + 7) % 7) as DayIndex)
}

/**
 * Keep the plan when the household changes which day its week starts. Always
 * moves forward to the new day, so the plan never ends before its dinners do.
 */
export function moveWeekStart(
  plan: WeekPlan,
  from: DayIndex,
  to: DayIndex,
): WeekPlan {
  const start = weekDate(plan.weekId)
  start.setDate(start.getDate() + weekRank(to, from))
  return {
    ...plan,
    weekId: formatDate(start),
    slots: plan.slots.map((s) => ({
      ...s,
      coverDays: moveDays(s.coverDays, from, to),
    })),
  }
}

export function addToHistory(
  history: PlanHistoryEntry[],
  plan: WeekPlan,
): PlanHistoryEntry[] {
  const recipeIds = plan.slots.flatMap((s) => s.recipeId ?? [])
  if (recipeIds.length === 0) return history
  const others = history.filter((h) => h.weekId !== plan.weekId)
  return [{ weekId: plan.weekId, recipeIds }, ...others].slice(0, HISTORY_WEEKS)
}

export function recentRecipeIds(
  history: PlanHistoryEntry[],
  currentWeekId: string,
  noRepeatWeeks: number,
): Set<string> {
  const current = weekDate(currentWeekId).getTime()
  const recent = history.filter((entry) => {
    if (entry.weekId === currentWeekId) return false
    // Rounded, so a clock change cannot shorten the window
    const weeksAgo = Math.round(
      (current - weekDate(entry.weekId).getTime()) / MS_PER_WEEK,
    )
    return weeksAgo <= noRepeatWeeks
  })
  return new Set(recent.flatMap((entry) => entry.recipeIds))
}
