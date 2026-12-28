import { existsSync, readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types'
import { aisleFor } from '../data/aisles'
import { portionMacros } from './macros'
import { scaleMethodStep } from './method'
import { isMealRecipe, mergeRecipe } from './recipes'
import { proteinChoices } from './proteinSwap'

const book = JSON.parse(readFileSync('public/recipes.json', 'utf-8')) as Recipe[]

const AMOUNT = /[\d½¼¾⅓⅔⅛]\s*(g|kg|ml|l|tsp|tbsp|cups?|oz|lbs?|tins?|cans?|cloves?)\b/i

describe.each(book.map((r) => [r.id, r] as const))('recipe book: %s', (_id, recipe) => {
  it('has every method amount linked to a scaling ingredient', () => {
    for (const step of recipe.method) {
      const withoutReferences = step.replace(/\{[^{}]+\}/g, '')
      // "2.5cm", oven times and "about 260g each" guides are not batch amounts
      const guide = withoutReferences.replace(/about \d+g (each )?with the bone/g, '')
      expect(guide).not.toMatch(AMOUNT)
    }
  })

  it.each([2, 4, 6])('reads cleanly for %i portions', (portions) => {
    for (const step of recipe.method) {
      const text = scaleMethodStep(
        step,
        recipe.ingredients,
        recipe.basePortions,
        portions,
        'metric',
      )
      expect(text).not.toMatch(/[{}]|NaN|undefined/)
    }
  })

  it('gives every ingredient a real amount except seasoning', () => {
    const unmeasured = recipe.ingredients.filter((i) => i.qty === null)
    for (const { name } of unmeasured) {
      expect(['Salt', 'Black pepper', 'Oil spray']).toContain(name)
    }
  })

  it('lists each ingredient once, with no amount hidden in its name', () => {
    const names = recipe.ingredients.map((i) => i.name)
    expect(new Set(names).size).toBe(names.length)
    for (const name of names) {
      expect(name.replace(/\((\d+% fat|\d+g jar)\)/, '')).not.toMatch(/[\d½¼¾]/)
    }
  })

  it('adds no more than ⅛ tsp salt a portion, and uses unsalted stock and butter', () => {
    for (const { name, qty, unit } of recipe.ingredients) {
      if (name === 'Salt' && unit === 'tsp') {
        expect(qty! / recipe.basePortions).toBeLessThanOrEqual(1 / 8)
      }
      if (/\bstock\b/.test(name)) expect(name).toContain('(no added salt)')
      expect(name).not.toBe('Butter')
    }
  })

  it('offers bottled juice wherever fresh fruit is only squeezed', () => {
    const squeezed = recipe.ingredients.filter((i) => i.juiceOnly)
    const text = recipe.method.join(' ')
    for (const { key } of squeezed) {
      expect(text).toContain(`the juice of {${key}} ${key}[s] (or {${key}:juice} bottled)`)
    }
    expect(text.match(/juice of \{/g)?.length ?? 0).toBe(squeezed.length)
  })

  it('has a phone-sized photo saved in the app (run scripts/shrink-photos.py)', () => {
    expect(recipe.image).toMatch(/^images\/recipes\/[^/]+\.webp$/)
    expect(statSync(`public/${recipe.image}`).size).toBeLessThan(350_000)
    const thumb = recipe.image!.replace('recipes/', 'recipes/thumbs/')
    expect(existsSync(`public/${thumb}`)).toBe(true)
  })

  it('has every ingredient in a shop section (add new ones to data/aisles.ts)', () => {
    const names = [
      ...proteinChoices(recipe).flatMap((protein) => mergeRecipe(recipe, { protein }).ingredients),
      ...(recipe.carbSideOptions ?? []).flatMap((side) => side.ingredients),
    ].map((i) => i.name)
    expect(names.filter((name) => aisleFor(name) === 'other')).toEqual([])
  })

  it('shows any wait of 30 minutes or more', () => {
    const waits = recipe.method.some((s) => /for at least 30 minutes/.test(s))
    expect(Boolean(recipe.ahead)).toBe(waits)
  })

  it.runIf(isMealRecipe(recipe))('has at least 35g protein with any meat swap', () => {
    for (const protein of proteinChoices(recipe)) {
      if (protein !== recipe.protein) expect(recipe.proteinMacros?.[protein]).toBeDefined()
      const swapped = mergeRecipe(recipe, { protein })
      expect(portionMacros(swapped).proteinPerPortionG).toBeGreaterThanOrEqual(35)
    }
  })

  it.runIf(isMealRecipe(recipe))('has at least 35g protein with any side', () => {
    const sides = recipe.carbSideOptions?.map((s) => s.id) ?? [null]
    for (const side of sides) {
      expect(portionMacros(recipe, side).proteinPerPortionG).toBeGreaterThanOrEqual(35)
    }
  })
})
