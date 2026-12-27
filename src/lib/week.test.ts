import { describe, expect, it } from 'vitest'
import { DEFAULT_HOUSEHOLD } from '../data/defaultHousehold'
import type { WeekPlan } from '../types'
import {
  addToHistory,
  createEmptyWeekPlan,
  isPastWeek,
  moveWeekStart,
  planAfter,
  recentRecipeIds,
} from './week'

const SUNDAY = 0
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
    expect(isPastWeek(next, SUNDAY, nextSunday)).toBe(false)
    expect(isPastWeek(next, SUNDAY, new Date(2027, 0, 10))).toBe(true)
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

describe('changing the day the week starts', () => {
  it.each([
    ['2026-12-27', 1, '2026-12-28'],
    ['2026-12-27', 4, '2026-12-31'],
    ['2027-01-03', 1, '2027-01-04'],
  ] as const)('never ends the week of %s early', (weekId, to, moved) => {
    expect(moveWeekStart(planned(weekId), 0, to).weekId).toBe(moved)
  })

  it('moves the evenings along, so no meal wraps round the week', () => {
    const [first, second] = moveWeekStart(planned('2026-12-27'), 0, 1).slots
    expect(first!.coverDays).toEqual([1, 2, 3])
    expect(second!.coverDays).toEqual([4, 5])
  })
})

it('counts the no-repeat window in whole weeks across a clock change', () => {
  const history = [{ weekId: '2026-09-20', recipeIds: ['curry'] }]
  expect(recentRecipeIds(history, '2026-11-01', 6).has('curry')).toBe(true)
  expect(recentRecipeIds(history, '2026-11-08', 6).has('curry')).toBe(false)
})
