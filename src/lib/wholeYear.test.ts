import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { DEFAULT_HOUSEHOLD } from '../data/defaultHousehold'
import type { PlanHistoryEntry, Recipe, WeekPlan } from '../types'
import { scaleMethodStep } from './method'
import { proteinChoices } from './proteinSwap'
import { randomiseUnlockedSlots } from './randomise'
import { mergeAllRecipes, mergeRecipe } from './recipes'
import { buildShopLines } from './shop'
import { formatAmountLine, formatIngredientAmount, formatShopAmount } from './units'
import { addToHistory, createEmptyWeekPlan, planAfter, recentRecipeIds } from './week'

const book: Recipe[] = JSON.parse(readFileSync('public/recipes.json', 'utf8'))
const recipes = mergeAllRecipes(book, {})
const BROKEN = /NaN|undefined|null|Infinity|[{}[\]]/

/** Repeatable dice, so a failure can be run again. */
function dice(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

it('plans a full year of weeks with no gaps, repeats or broken shop lines', () => {
  const random = dice(42)
  const { noRepeatWeeks, oncePerWeekProteins } = DEFAULT_HOUSEHOLD
  let history: PlanHistoryEntry[] = []
  let plan: WeekPlan = createEmptyWeekPlan(DEFAULT_HOUSEHOLD, '2027-01-03')
  for (let week = 0; week < 52; week++) {
    const blocked = recentRecipeIds(history, plan.weekId, noRepeatWeeks)
    const { slots, errors } = randomiseUnlockedSlots(
      recipes,
      plan.slots,
      blocked,
      oncePerWeekProteins,
      random,
    )
    expect(errors).toEqual([])
    for (const slot of slots) expect(blocked.has(slot.recipeId!)).toBe(false)
    for (const line of buildShopLines(slots, recipes, {})) {
      expect(formatAmountLine(formatShopAmount(line, 'metric'))).not.toMatch(BROKEN)
    }
    plan = { ...plan, slots }
    history = addToHistory(history, plan)
    plan = planAfter(plan, DEFAULT_HOUSEHOLD, new Date(2027, 0, 3))
  }
  expect(history).toHaveLength(52)
})

it('writes sensible amounts for every recipe, meat and portion count', () => {
  for (const recipe of book) {
    for (const protein of proteinChoices(recipe)) {
      const dish = mergeRecipe(recipe, { protein })
      if (protein !== recipe.protein) {
        expect(dish.ingredients.map((i) => i.name)).not.toEqual(
          mergeRecipe(recipe).ingredients.map((i) => i.name),
        )
      }
      for (let portions = 2; portions <= 14; portions++) {
        for (const units of ['metric', 'us'] as const) {
          const text = [
            ...dish.ingredients.map((i) =>
              formatAmountLine(formatIngredientAmount(i, dish.basePortions, portions, units)),
            ),
            ...dish.method.map((step) =>
              scaleMethodStep(step, dish.ingredients, dish.basePortions, portions, units),
            ),
          ].join('\n')
          expect(text, `${recipe.id} for ${portions}`).not.toMatch(BROKEN)
          expect(text, `${recipe.id} for ${portions}`).not.toMatch(/(^|\s)0(g|ml| )/m)
        }
      }
    }
  }
})
