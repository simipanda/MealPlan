import { describe, expect, it } from 'vitest'
import { DEFAULT_HOUSEHOLD } from '../data/defaultHousehold'
import type { DayIndex, WeekPlan } from '../types'
import {
  addToHistory,
  createEmptyWeekPlan,
  isPastWeek,
  planAfter,
  planStartDay,
  recentRecipeIds,
  startsInFuture,
} from './week'

const wednesday = new Date(2026, 11, 30)
const nextSunday = new Date(2027, 0, 3)

function planned(weekId: string): WeekPlan {
  const plan = createEmptyWeekPlan(DEFAULT_HOUSEHOLD, weekId)
  plan.slots[0]!.recipeId = 'lasagne'
  return plan
}

describe('starting next week', () => {
  it('survives into the week it was planned for', () => {
    const next = planAfter(planned('2026-12-27'), DEFAULT_HOUSEHOLD, wednesday)
    expect(next.weekId).toBe('2027-01-03')
    expect(isPastWeek(next, nextSunday)).toBe(false)
    expect(isPastWeek(next, new Date(2027, 0, 10))).toBe(true)
  })

  it('remembers what was just cooked', () => {
    const plan = planned('2026-12-27')
    const next = planAfter(plan, DEFAULT_HOUSEHOLD, wednesday)
    const recent = recentRecipeIds(addToHistory([], plan), next.weekId, 6)
    expect(recent.has('lasagne')).toBe(true)
  })

  it('moves on even when nothing was planned', () => {
    const empty = createEmptyWeekPlan(DEFAULT_HOUSEHOLD, '2026-12-27')
    expect(planAfter(empty, DEFAULT_HOUSEHOLD, wednesday).weekId).toBe('2027-01-03')
  })

  it('catches up to today after weeks away', () => {
    expect(planAfter(planned('2026-11-01'), DEFAULT_HOUSEHOLD, wednesday).weekId).toBe('2026-12-27')
  })
})

describe('changing the day new weeks start', () => {
  const plan = planned('2026-12-27') // Sunday to Saturday 2 January
  const startingOn = (weekStartDay: DayIndex) => ({ ...DEFAULT_HOUSEHOLD, weekStartDay })

  it('keeps all seven evenings of this week', () => {
    for (let d = 0; d < 7; d++) {
      expect(isPastWeek(plan, new Date(2026, 11, 27 + d))).toBe(false)
    }
    expect(isPastWeek(plan, nextSunday)).toBe(true)
  })

  it.each([
    [0, '2027-01-03'],
    [1, '2027-01-04'],
    [2, '2027-01-05'],
    [3, '2027-01-06'],
    [4, '2026-12-31'],
    [5, '2027-01-01'],
    [6, '2027-01-02'],
  ] as const)('is ready to plan as soon as this week is over (day %i)', (day, weekId) => {
    const next = planAfter(plan, startingOn(day), nextSunday)
    expect(next.weekId).toBe(weekId)
    expect(planStartDay(next)).toBe(day)
    expect(isPastWeek(next, nextSunday)).toBe(false)
    expect(startsInFuture(next, nextSunday)).toBe(weekId > '2027-01-03')
  })
})

it('counts the no-repeat window in whole weeks across a clock change', () => {
  const history = [{ weekId: '2026-09-20', recipeIds: ['curry'] }]
  expect(recentRecipeIds(history, '2026-11-01', 6).has('curry')).toBe(true)
  expect(recentRecipeIds(history, '2026-11-08', 6).has('curry')).toBe(false)
})
