import { describe, expect, it } from 'vitest'
import type { MealSlot } from '../types'
import {
  coverDaysForPortions,
  overlapWarning,
  syncSlotFromCoverDays,
  syncSlotFromPortions,
} from './coverage'

describe('coverage helpers', () => {
  it('never runs past the end of the week, where the cook night would move', () => {
    expect(coverDaysForPortions(5, 6, 2, 0)).toEqual([5, 6])
    expect(coverDaysForPortions(5, 6, 2, 1)).toEqual([5, 6, 0])
  })

  it('maps 6 portions / 2 people → 3 evenings from cook day', () => {
    expect(syncSlotFromPortions(0, 6, 2, 0)).toEqual({
      portions: 6,
      coverDays: [0, 1, 2],
    })
  })

  it('never goes below the 2 portion minimum', () => {
    expect(syncSlotFromPortions(0, 1, 2, 0)).toEqual({
      portions: 2,
      coverDays: [0],
    })
    expect(syncSlotFromCoverDays([0], 1).portions).toBe(2)
  })

  it('stops coverage before a day owned by another meal', () => {
    expect(coverDaysForPortions(0, 6, 2, 0, new Set([1]))).toEqual([0])
  })

  it('maps cover days back to portions via people per evening', () => {
    expect(syncSlotFromCoverDays([0, 1], 2).portions).toBe(4)
  })
})

describe('coverage conflicts', () => {
  const slots: MealSlot[] = [
    {
      id: 'meal-1',
      cookId: 'cook1',
      recipeId: 'a',
      locked: false,
      portions: 2,
      coverDays: [0, 1],
    },
    {
      id: 'meal-2',
      cookId: 'cook2',
      recipeId: 'b',
      locked: false,
      portions: 2,
      coverDays: [3, 4],
    },
  ]

  it('reports overlapping coverage', () => {
    const overlapping: MealSlot[] = [
      { ...slots[0]!, coverDays: [0, 3] },
      { ...slots[1]!, coverDays: [3, 4] },
    ]
    expect(
      overlapWarning(overlapping, (id) => (id === 'cook1' ? 'Sim' : 'Adam')),
    ).toMatch(/Wed/)
  })
})

it('warns when one cook has two meals on the same evening', () => {
  const meal = { cookId: 'cook1' as const, recipeId: null, locked: false, portions: 2, coverDays: [2 as const] }
  expect(overlapWarning([{ ...meal, id: 'a' }, { ...meal, id: 'b' }], () => 'Sim')).toMatch(/Tue/)
})
