import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_HOUSEHOLD } from '../data/defaultHousehold'
import {
  loadHistory,
  loadHousehold,
  loadShop,
  loadTagOverrides,
  loadWeekPlan,
  makeBackup,
  restoreBackup,
  saveHousehold,
  saveTagOverrides,
  saveWeekPlan,
} from './storage'
import { createEmptyWeekPlan } from './week'

let saved: Map<string, string>

beforeEach(() => {
  saved = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
    removeItem: (key: string) => void saved.delete(key),
  })
})

describe('what survives closing the app', () => {
  it('keeps the chosen side carb', () => {
    const plan = createEmptyWeekPlan(DEFAULT_HOUSEHOLD)
    plan.slots[0] = { ...plan.slots[0]!, recipeId: 'a', carbSideId: 'couscous' }
    saveWeekPlan(plan)
    expect(loadWeekPlan(DEFAULT_HOUSEHOLD)).toEqual(plan)
  })

  it('keeps once-per-week choices, even none or only red meats', () => {
    loadHousehold()
    for (const oncePerWeekProteins of [[], ['red', 'lamb', 'pork']] as const) {
      saveHousehold({
        ...DEFAULT_HOUSEHOLD,
        oncePerWeekProteins: [...oncePerWeekProteins],
      })
      expect(loadHousehold().oncePerWeekProteins).toEqual(oncePerWeekProteins)
    }
  })

  it('keeps the first once-per-week choice made on a new phone', () => {
    const household = loadHousehold()
    saveHousehold({ ...household, oncePerWeekProteins: ['red', 'lamb', 'pork'] })
    expect(loadHousehold().oncePerWeekProteins).toEqual(['red', 'lamb', 'pork'])
  })

  it('raises an old 1-portion default to the 2 portion minimum', () => {
    const [first] = DEFAULT_HOUSEHOLD.mealTemplates
    saveHousehold({ ...DEFAULT_HOUSEHOLD, mealTemplates: [{ ...first!, portions: 1 }] })
    expect(loadHousehold().mealTemplates[0]!.portions).toBe(2)
  })

  it('starts clean instead of crashing on damaged data', () => {
    for (const key of ['planHistory', 'tagOverrides', 'shop', 'weekPlan', 'household']) {
      for (const damaged of ['null', '"text"', '{"slots":5}', '{oops']) {
        saved.set(`mealplan.${key}`, damaged)
        expect(Array.isArray(loadHistory())).toBe(true)
        expect(typeof loadTagOverrides()).toBe('object')
        expect(loadTagOverrides()).not.toBeNull()
        expect(loadShop().extras).toEqual([])
        expect(loadWeekPlan(loadHousehold()).slots.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('backup', () => {
  it('brings everything back on a new phone', () => {
    saveHousehold(loadHousehold())
    saveTagOverrides({ keema: { note: 'Less chilli', rating: 4 } })
    const before = new Map(saved)
    const backup = makeBackup()
    saved.clear()
    saveTagOverrides({ other: { rating: 1 } })
    expect(restoreBackup(backup)).toBe(true)
    expect(saved).toEqual(before)
  })

  it('changes nothing for any other file', () => {
    saveTagOverrides({ keema: { rating: 4 } })
    for (const text of ['', 'hello', 'null', '{}', '{"app":"MealPlan"}', '{"app":"Other","data":{}}']) {
      expect(restoreBackup(text)).toBe(false)
    }
    expect(loadTagOverrides()).toEqual({ keema: { rating: 4 } })
  })
})
