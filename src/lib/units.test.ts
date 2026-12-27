import { describe, expect, it } from 'vitest'
import type { Ingredient, IngredientUnit } from '../types'
import {
  formatAmountLine,
  formatIngredientAmount,
  formatShopAmount,
  scaleQty,
} from './units'

describe('scaleQty', () => {
  it('scales 4-portion recipe to 6 portions', () => {
    expect(scaleQty(200, 4, 6)).toBe(300)
  })

  it('leaves null qty alone', () => {
    expect(scaleQty(null, 4, 6)).toBeNull()
  })
})

describe('formatIngredientAmount', () => {
  it('shows metric primary with US oz in brackets for grams', () => {
    const formatted = formatIngredientAmount(
      { name: 'beef', qty: 500, unit: 'g' },
      4,
      4,
      'metric',
    )
    expect(formatted.primary).toBe('500g')
    expect(formatted.secondary).toMatch(/oz/)
    expect(formatAmountLine(formatted)).toMatch(/500g \(.+oz\)/)
  })

  it('shows US cups primary with ml in brackets for liquids', () => {
    const formatted = formatIngredientAmount(
      { name: 'stock', qty: 240, unit: 'ml' },
      2,
      2,
      'us',
    )
    expect(formatted.primary).toMatch(/cup/)
    expect(formatted.secondary).toBe('240ml')
  })

  it('keeps to-taste without conversion', () => {
    const formatted = formatIngredientAmount(
      { name: 'salt', qty: null, unit: 'toTaste' },
      4,
      6,
      'us',
    )
    expect(formatted.primary).toBe('to taste')
    expect(formatted.secondary).toBeNull()
  })
})

describe('kitchen-friendly amounts', () => {
  function show(
    qty: number,
    unit: IngredientUnit,
    target: number,
    extra: Partial<Ingredient> = {},
  ) {
    return formatAmountLine(
      formatIngredientAmount({ name: 'x', qty, unit, ...extra }, 4, target, 'metric'),
    )
  }

  it('uses spoon fractions instead of decimals', () => {
    expect(show(1, 'tsp', 2)).toBe('½ tsp')
    expect(show(1, 'tsp', 6)).toBe('1½ tsp')
    expect(show(0.5, 'tsp', 6)).toBe('¾ tsp')
  })

  it('turns three teaspoons into a tablespoon, and small tablespoons into teaspoons', () => {
    expect(show(2, 'tsp', 6)).toBe('1 tbsp')
    expect(show(1, 'tbsp', 2)).toBe('1½ tsp')
    expect(show(4, 'tsp', 4)).toBe('1 tbsp + 1 tsp')
    expect(show(5, 'tbsp', 2)).toBe('2½ tbsp')
  })

  it('gives the weight for part tins', () => {
    expect(show(1, 'tin', 6)).toBe('600g (1½ tins)')
    expect(show(1, 'tin', 4)).toBe('1 tin (400g)')
    expect(show(1, 'tin', 6, { name: 'Coconut milk' })).toBe('600ml (1½ tins)')
  })

  it('uses the drained weight for tinned beans and chickpeas', () => {
    expect(show(1, 'tin', 2, { name: 'Kidney beans' })).toBe('120g (½ tin, drained)')
    expect(show(1, 'tin', 2, { name: 'Kidney beans in chilli sauce' })).toBe(
      '200g (½ tin)',
    )
  })

  it('shows part vegetables as fractions and never splits whole items', () => {
    expect(show(1, 'each', 6)).toBe('1½')
    expect(show(1, 'each', 6, { whole: true })).toBe('2')
    expect(show(1, 'each', 2, { whole: true })).toBe('1')
  })

  it('scales pinches', () => {
    expect(show(2, 'pinch', 6)).toBe('3 pinches')
  })
})

describe('formatShopAmount', () => {
  it('rounds tins and vegetables up to what you must buy', () => {
    const tins = { name: 'Chopped tomatoes', qty: 1.5, unit: 'tin' as const }
    expect(formatAmountLine(formatShopAmount(tins, 'metric'))).toBe('2 tins (uses 1½)')
    const onion = { name: 'Onion', qty: 1.25, unit: 'each' as const }
    expect(formatAmountLine(formatShopAmount(onion, 'metric'))).toBe('2 (uses 1¼)')
  })

  it('does not round up exact amounts', () => {
    const tins = { name: 'Chopped tomatoes', qty: 2, unit: 'tin' as const }
    expect(formatAmountLine(formatShopAmount(tins, 'metric'))).toBe('2 tins')
  })
})

describe('fresh fruit or bottled juice', () => {
  it('offers bottled juice for fruit that is only squeezed', () => {
    const lemon = { name: 'Lemon', qty: 1, unit: 'each', juiceOnly: true } as const
    expect(formatIngredientAmount(lemon, 4, 4, 'metric')).toEqual({
      primary: '1',
      secondary: 'or 3 tbsp juice',
    })
    expect(formatIngredientAmount(lemon, 4, 8, 'metric')).toEqual({
      primary: '2',
      secondary: 'or 6 tbsp juice',
    })
  })

  it('offers fresh fruit for juice, but not juice for wedges', () => {
    const juice = { name: 'Lime juice', qty: 4, unit: 'tbsp' } as const
    expect(formatIngredientAmount(juice, 4, 4, 'metric').secondary).toBe('or 2 limes')
    const wedges = { name: 'Lime', qty: 1, unit: 'each' } as const
    expect(formatIngredientAmount(wedges, 4, 4, 'metric').secondary).toBeNull()
  })

  it('tells the shop how much could be bottled', () => {
    const line = { name: 'Lemon', qty: 2.5, unit: 'each', juiceTbsp: 4.5 } as const
    expect(formatShopAmount(line, 'metric')).toEqual({
      primary: '3',
      secondary: 'uses 2½, 4½ tbsp juice can be bottled',
    })
  })
})

describe('white sauce jars', () => {
  const sauce = { name: 'White lasagne sauce (jar)', qty: 655, unit: 'g' } as const

  it.each([
    [2, '330g', '1 × 440g jar'],
    [4, '655g', '2 × 440g jars or 1 × 655g'],
    [6, '985g', '3 × 440g jars'],
  ])('says what to buy for %i portions', (portions, primary, secondary) => {
    expect(formatIngredientAmount(sauce, 4, portions, 'metric')).toEqual({
      primary,
      secondary,
    })
  })

  it('says the same on the shop list', () => {
    expect(formatShopAmount(sauce, 'metric').secondary).toBe('2 × 440g jars or 1 × 655g')
  })
})

describe('nouns match the amount shown', () => {
  it.each([
    [1.1, '1 clove'],
    [0.95, '1 clove'],
    [1.25, '1¼ cloves'],
    [2, '2 cloves'],
  ])('%s cloves', (qty, shown) => {
    const garlic = { name: 'Garlic', qty, unit: 'clove' as const }
    expect(formatIngredientAmount(garlic, 1, 1, 'metric').primary).toBe(shown)
  })
})
