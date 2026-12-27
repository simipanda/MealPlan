import { describe, expect, it } from 'vitest'
import type { Recipe } from '../types'
import {
  ingredientsForProtein,
  otherMeats,
  proteinChoices,
  rewriteMeatName,
} from './proteinSwap'

const ramenBase: Recipe = {
  id: 'easiest-ramen',
  title: 'Easiest ramen',
  basePortions: 2,
  totalMinutes: 40,
  cookTag: 'either',
  protein: 'pork',
  proteinOptions: ['pork', 'white'],
  proteinOptionLabels: { pork: 'Pork', white: 'Chicken' },
  cuisine: 'japanese',
  indulgence: 'light',
  kidFriendly: false,
  method: [],
  ingredients: [
    { name: 'Ground pork', qty: 150, unit: 'g' },
    { name: 'Ramen noodles', qty: 113, unit: 'g' },
  ],
}

describe('rewriteMeatName', () => {
  it('swaps ground pork to chicken', () => {
    expect(rewriteMeatName('Ground pork', 'chicken')).toBe('Ground chicken')
  })

  it('swaps lean ground beef or turkey to turkey', () => {
    expect(rewriteMeatName('Lean ground beef or turkey', 'turkey')).toBe(
      'Lean ground turkey',
    )
  })

  it('swaps stir-fry strips', () => {
    expect(rewriteMeatName('Beef stir-fry strips', 'chicken')).toBe(
      'Chicken stir-fry strips',
    )
  })

  it('uses the fat level lamb mince is sold at', () => {
    expect(rewriteMeatName('Lean beef mince (5% fat)', 'lamb')).toBe(
      'Lean lamb mince (10% fat)',
    )
  })

  it('leaves bacon alone', () => {
    expect(rewriteMeatName('Thick center cut bacon', 'turkey')).toBe(
      'Thick center cut bacon',
    )
  })
})

describe('ingredientsForProtein', () => {
  it('keeps grams and renames meat when swapping', () => {
    const next = ingredientsForProtein(ramenBase.ingredients, ramenBase, 'white')
    expect(next[0]).toEqual({ name: 'Ground chicken', qty: 150, unit: 'g' })
    expect(next[1].name).toBe('Ramen noodles')
  })
})

describe('proteinChoices', () => {
  it('includes default and options', () => {
    expect(proteinChoices(ramenBase)).toEqual(['pork', 'white'])
    // Same order after a swap, so the buttons stay put
    expect(proteinChoices({ ...ramenBase, protein: 'white' })).toEqual([
      'pork',
      'white',
    ])
  })
})

describe('otherMeats', () => {
  const g = (name: string) => ({ name, qty: 100, unit: 'g' as const })

  it('flags pork in a chicken dish', () => {
    const ingredients = [g('Chicken breast'), g('Prosciutto')]
    expect(otherMeats({ protein: 'white', ingredients })).toEqual(['pork'])
  })

  it('ignores the main meat and stock', () => {
    const ingredients = [g('Lean pork mince (5% fat)'), g('Beef stock (no added salt)')]
    expect(otherMeats({ protein: 'pork', ingredients })).toEqual([])
  })
})
