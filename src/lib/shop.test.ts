import { describe, expect, it } from 'vitest'
import type { EffectiveRecipe, MealSlot } from '../types'
import {
  buildShopLines,
  groupShopLines,
  isTicked,
  shopForNewWeek,
  shopMessage,
  type ShopLine,
} from './shop'
import { EMPTY_SHOP } from './storage'

const recipes: EffectiveRecipe[] = [
  {
    id: 'a',
    title: 'A',
    basePortions: 2,
    totalMinutes: 30,
    cuisine: 'misc',
    method: [],
    cookTag: 'cook1',
    protein: 'veg',
    baseProtein: 'veg',
    rating: null,
    indulgence: 'light',
    kidFriendly: true,
    ingredients: [
      { name: 'Onion', qty: 1, unit: 'each' },
      { name: 'Stock', qty: 200, unit: 'ml' },
    ],
  },
  {
    id: 'b',
    title: 'B',
    basePortions: 2,
    totalMinutes: 40,
    cuisine: 'british',
    method: [],
    cookTag: 'cook2',
    protein: 'white',
    baseProtein: 'white',
    rating: null,
    indulgence: 'light',
    kidFriendly: false,
    ingredients: [
      { name: 'onion', qty: 1, unit: 'each' },
      { name: 'Chicken', qty: 400, unit: 'g' },
    ],
  },
]

const slots: MealSlot[] = [
  {
    id: 'meal-1',
    cookId: 'cook1',
    recipeId: 'a',
    locked: true,
    portions: 4,
    coverDays: [0, 1],
  },
  {
    id: 'meal-2',
    cookId: 'cook2',
    recipeId: 'b',
    locked: true,
    portions: 4,
    coverDays: [3, 4],
  },
]

describe('buildShopLines', () => {
  it('merges same ingredient name+unit and scales portions', () => {
    const lines = buildShopLines(slots, recipes, {
      cook1: 'Sim',
      cook2: 'Adam',
    })
    const onion = lines.find((l) => l.name.toLowerCase() === 'onion')
    expect(onion?.qty).toBe(4)
    expect(onion?.fromMeals).toEqual(['Sim', 'Adam'])
    const chicken = lines.find((l) => l.name === 'Chicken')
    expect(chicken?.qty).toBe(800)
  })

  it('puts teaspoons and tablespoons of the same thing on one line', () => {
    const spoons = recipes.map((r, i) => ({
      ...r,
      ingredients: [
        { name: 'Soy sauce', qty: 1, unit: i === 0 ? ('tsp' as const) : ('tbsp' as const) },
      ],
    }))
    const lines = buildShopLines(slots, spoons, { cook1: 'Sim', cook2: 'Adam' })
    expect(lines).toHaveLength(1)
    // 2 tsp + 2 tbsp
    expect(lines[0]).toMatchObject({ qty: 8, unit: 'tsp' })
  })

  it('appends extras at the end', () => {
    const lines = buildShopLines(
      slots,
      recipes,
      { cook1: 'Sim', cook2: 'Adam' },
      [{ id: '1', label: 'Toilet paper' }],
    )
    expect(lines.at(-1)?.name).toBe('Toilet paper')
    expect(lines.at(-1)?.isExtra).toBe(true)
  })

  it('treats toTaste garlic as real garlic (cloves) and merges with measured', () => {
    const withGarlic: EffectiveRecipe[] = [
      {
        ...recipes[0]!,
        id: 'soup',
        ingredients: [
          { name: 'Garlic', qty: null, unit: 'toTaste' },
          { name: 'Stock', qty: 200, unit: 'ml' },
        ],
      },
      {
        ...recipes[1]!,
        id: 'tacos',
        ingredients: [
          { name: 'Garlic', qty: 2, unit: 'clove' },
          { name: 'Beef mince', qty: 500, unit: 'g' },
        ],
      },
    ]
    const lines = buildShopLines(
      [
        { ...slots[0]!, recipeId: 'soup' },
        { ...slots[1]!, recipeId: 'tacos' },
      ],
      withGarlic,
      { cook1: 'Sim', cook2: 'Adam' },
    )
    const garlicLines = lines.filter((l) => l.name.toLowerCase() === 'garlic')
    expect(garlicLines).toHaveLength(1)
    expect(garlicLines[0]?.unit).toBe('clove')
    // toTaste → 2 cloves + taco 2×(4/2) = 4 → 6 total
    expect(garlicLines[0]?.qty).toBe(6)
    expect(garlicLines[0]?.fromMeals).toEqual(['Sim', 'Adam'])
  })

  it('adds the selected side carb to the shop (defaults to first option)', () => {
    const withSides: EffectiveRecipe = {
      ...recipes[0]!,
      id: 'chasseur',
      ingredients: [{ name: 'Chicken', qty: 500, unit: 'g' }],
      carbSideOptions: [
        {
          id: 'crusty-bread',
          label: 'Crusty bread',
          ingredients: [{ name: 'Crusty bread', qty: 1, unit: 'each' }],
        },
        {
          id: 'couscous',
          label: 'Couscous',
          ingredients: [{ name: 'Couscous (dry)', qty: 280, unit: 'g' }],
        },
      ],
    }
    const defaulted = buildShopLines(
      [{ ...slots[0]!, recipeId: 'chasseur', portions: 2 }],
      [withSides],
      { cook1: 'Sim', cook2: 'Adam' },
    )
    expect(defaulted.find((l) => l.name === 'Crusty bread')?.qty).toBe(1)
    expect(defaulted.find((l) => l.name === 'Couscous (dry)')).toBeUndefined()

    const picked = buildShopLines(
      [
        {
          ...slots[0]!,
          recipeId: 'chasseur',
          portions: 4,
          carbSideId: 'couscous',
        },
      ],
      [withSides],
      { cook1: 'Sim', cook2: 'Adam' },
    )
    // 280g for base 2 → ×2 for 4 portions
    expect(picked.find((l) => l.name === 'Couscous (dry)')?.qty).toBe(560)
    expect(picked.find((l) => l.name === 'Crusty bread')).toBeUndefined()
  })

  it('lists toTaste-only garlic as cloves so it still appears to buy', () => {
    const onlyLoose: EffectiveRecipe[] = [
      {
        ...recipes[0]!,
        id: 'soup',
        ingredients: [{ name: 'Garlic', qty: null, unit: 'toTaste' }],
      },
    ]
    const lines = buildShopLines(
      [{ ...slots[0]!, recipeId: 'soup' }],
      onlyLoose,
      { cook1: 'Sim', cook2: 'Adam' },
    )
    const garlic = lines.find((l) => l.name.toLowerCase() === 'garlic')
    expect(garlic?.unit).toBe('clove')
    expect(garlic?.qty).toBe(2)
    expect(garlic?.fromMeals).toEqual(['Sim'])
  })

  it('merges sauce ingredients into the shop without planning them', () => {
    const dressing: EffectiveRecipe = {
      id: 'dressing',
      title: 'Cilantro lime dressing',
      basePortions: 2,
      totalMinutes: 10,
      cuisine: 'mexican',
      method: [],
      cookTag: 'either',
      protein: 'veg',
      baseProtein: 'veg',
      rating: null,
      catalog: 'sauce',
      indulgence: 'light',
      kidFriendly: true,
      ingredients: [
        { name: 'Lime juice', qty: 60, unit: 'ml' },
        { name: 'Onion', qty: 0.5, unit: 'each' },
      ],
    }
    const lines = buildShopLines(
      slots,
      [...recipes, dressing],
      { cook1: 'Sim', cook2: 'Adam' },
      [],
      [{ recipeId: 'dressing', portions: 2 }],
    )
    const lime = lines.find((l) => l.name === 'Lime juice')
    expect(lime?.qty).toBe(60)
    expect(lime?.fromMeals).toContain('Cilantro lime dressing')
    const onion = lines.find((l) => l.name.toLowerCase() === 'onion')
    // meals: 4 + sauce: 0.5
    expect(onion?.qty).toBe(4.5)
  })
})

describe('one shop line per item', () => {
  function shop(...ingredients: EffectiveRecipe['ingredients']) {
    const recipe = { ...recipes[0]!, ingredients }
    return buildShopLines([{ ...slots[0]!, portions: 2 }], [recipe], {})
  }

  it.each([
    [{ name: 'Olive oil', qty: 2, unit: 'tbsp' }, { name: 'Olive oil', qty: 100, unit: 'ml' }],
    [{ name: 'Olive oil', qty: 100, unit: 'ml' }, { name: 'Olive oil', qty: 2, unit: 'tbsp' }],
  ] as const)('adds spoons to a weighed or poured amount', (a, b) => {
    const lines = shop(a, b)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ qty: 130, unit: 'ml' })
  })

  it('keeps spoons as spoons when nothing is weighed', () => {
    expect(shop({ name: 'Honey', qty: 2, unit: 'tsp' })[0]).toMatchObject({
      qty: 2,
      unit: 'tsp',
    })
  })

  it('keeps bottled juice apart from fresh fruit', () => {
    const lines = shop(
      { name: 'Lemon', qty: 1, unit: 'each' },
      { name: 'Lemon juice', qty: 3, unit: 'tbsp' },
    )
    expect(lines.map((l) => l.name)).toEqual(['Lemon', 'Lemon juice'])
  })
})

describe('ticks', () => {
  const line = { key: 'onion::each', name: 'Onion', qty: 2, unit: 'each' as const, fromMeals: [] }

  it('stays ticked until more is needed than was bagged', () => {
    const checked = { 'onion::each': 2 }
    expect(isTicked(line, checked)).toBe(true)
    expect(isTicked({ ...line, qty: 1 }, checked)).toBe(true)
    expect(isTicked({ ...line, qty: 4 }, checked)).toBe(false)
  })

  it('understands ticks saved by older versions', () => {
    expect(isTicked(line, { 'onion::each': true })).toBe(true)
    expect(isTicked(line, { 'onion::each': false })).toBe(false)
  })
})

it('buys the whole eggs each meal uses, not the rounded total', () => {
  const eggs = (id: string, qty: number): EffectiveRecipe => ({
    ...recipes[0]!, id, basePortions: 4,
    ingredients: [{ name: 'Eggs', qty, unit: 'each', whole: true }],
  })
  const slot = (recipeId: string, portions: number): MealSlot => ({
    id: recipeId, cookId: 'cook1', recipeId, locked: false, portions, coverDays: [0],
  })
  const [line] = buildShopLines(
    [slot('soup', 3), slot('meatballs', 2)], [eggs('soup', 2), eggs('meatballs', 1)], {},
  )
  expect(line!.qty).toBe(3)
})

it('starts a new week with only the extras, still ticked if bagged', () => {
  const extras = [
    { id: '1', label: 'Toilet paper' },
    { id: '2', label: 'Bin bags' },
  ]
  expect(
    shopForNewWeek({
      checked: { 'onion::each': 2, 'extra::1': 0, 'extra::deleted': 0 },
      extras,
      sauces: [{ recipeId: 'dressing', portions: 4 }],
      restock: { 'salt::loose': true },
    }),
  ).toEqual({ checked: { 'extra::1': 0 }, extras, sauces: [], restock: {} })
})

describe('sorting the list for the shop', () => {
  const line = (name: string, more: Partial<ShopLine> = {}): ShopLine => ({
    key: `${name.toLowerCase()}::g`,
    name,
    qty: 1,
    unit: 'g',
    fromMeals: [],
    ...more,
  })
  const lines = [
    line('Chicken breast'),
    line('Olive oil'),
    line('Onion'),
    line('Toilet paper', { key: 'extra::1', isExtra: true }),
  ]
  const ids = (shop = EMPTY_SHOP) => groupShopLines(lines, shop).sections.map((s) => s.id)

  it('puts the cupboard check first, then sections, then extras', () => {
    expect(ids()).toEqual(['cupboard', 'veg', 'meat', 'extras'])
  })

  it('moves a cupboard item that ran low into the shop', () => {
    const shop = { ...EMPTY_SHOP, restock: { 'olive oil::g': true } }
    expect(ids(shop)).toEqual(['veg', 'meat', 'spices', 'extras'])
    expect(groupShopLines(lines, shop)).toMatchObject({ toBuy: 4, toCheck: 0 })
  })

  it('moves ticked items out of the way and leaves them off the message', () => {
    const grouped = groupShopLines(lines, { ...EMPTY_SHOP, checked: { 'onion::g': 1 } })
    expect(grouped.got.map((l) => l.name)).toEqual(['Onion'])
    const text = shopMessage(grouped, ['Curry (Sim)'], () => '1g')
    expect(text).toContain('Dinners: Curry (Sim)')
    expect(text).toContain('*Raw meat & fish*\n- Chicken breast: 1g')
    expect(text).toContain('- Toilet paper')
    expect(text).not.toContain('Onion')
  })
})
