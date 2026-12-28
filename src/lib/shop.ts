import { AISLES, aisleFor, isCupboardItem, type AisleId } from '../data/aisles'
import type {
  EffectiveRecipe,
  Ingredient,
  IngredientUnit,
  MealSlot,
  ShopExtra,
  ShopSauceAdd,
  ShopState,
} from '../types'
import { selectedCarbSide } from './carbSides'
import { isSauceRecipe } from './recipes'
import { amountUsed, juiceTbsp } from './units'

export interface ShopLine {
  key: string
  name: string
  qty: number | null
  unit: IngredientUnit
  fromMeals: string[]
  isExtra?: boolean
  extraId?: string
  /** Part of this fresh fruit that could be bottled juice instead. */
  juiceTbsp?: number
}

/** Ticked, unless the plan now needs more than was bagged. */
export function isTicked(line: ShopLine, checked: ShopState['checked']): boolean {
  const ticked = checked[line.key]
  if (typeof ticked !== 'number') return ticked === true
  return (line.qty ?? 0) <= ticked + 0.001
}

/** Last week's ticks and sauces go; extras (and whether they were bagged) stay. */
export function shopForNewWeek(shop: ShopState): ShopState {
  const extraKeys = new Set(shop.extras.map((e) => extraKey(e.id)))
  return {
    checked: Object.fromEntries(
      Object.entries(shop.checked).filter(([key]) => extraKeys.has(key)),
    ),
    extras: shop.extras,
    sauces: [],
    restock: {},
  }
}

export interface ShopSection {
  id: AisleId | 'cupboard' | 'extras'
  label: string
  lines: ShopLine[]
}

export interface GroupedShop {
  /** Still to check or buy: cupboard first, then the walk round the shop. */
  sections: ShopSection[]
  /** Ticked, out of the way so nothing left to buy is missed. */
  got: ShopLine[]
  toBuy: number
  toCheck: number
}

export function groupShopLines(lines: ShopLine[], shop: ShopState): GroupedShop {
  const got = lines.filter((l) => isTicked(l, shop.checked))
  const left = lines.filter((l) => !isTicked(l, shop.checked))
  const inCupboard = (l: ShopLine) =>
    !l.isExtra && isCupboardItem(l.name) && !shop.restock[l.key]
  const cupboard = left.filter(inCupboard)
  const buy = left.filter((l) => !inCupboard(l))
  const sections: ShopSection[] = [
    { id: 'cupboard', label: 'Check your cupboard', lines: cupboard },
    ...AISLES.map(({ id, label }) => ({
      id,
      label,
      lines: buy.filter((l) => !l.isExtra && aisleFor(l.name) === id),
    })),
    { id: 'extras', label: 'Extras', lines: buy.filter((l) => l.isExtra) },
  ]
  return {
    sections: sections.filter((s) => s.lines.length > 0),
    got,
    toBuy: buy.length,
    toCheck: cupboard.length,
  }
}

/** The list as a message. Stars show as bold in WhatsApp. */
export function shopMessage(
  grouped: GroupedShop,
  dinners: string[],
  amountOf: (line: ShopLine) => string,
): string {
  const parts = ['*Shopping list*']
  if (dinners.length > 0) parts.push(`Dinners: ${dinners.join(', ')}`)
  for (const section of grouped.sections) {
    const items = section.lines.map((l) => {
      const amount = l.isExtra ? '' : amountOf(l)
      return `- ${l.name}${amount ? `: ${amount}` : ''}`
    })
    parts.push([`*${section.label}*`, ...items].join('\n'))
  }
  if (grouped.sections.length === 0) parts.push('Everything is ticked off.')
  return parts.join('\n\n')
}

function extraKey(id: string): string {
  return `extra::${id}`
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase()
}

function isLooseUnit(unit: IngredientUnit): boolean {
  return unit === 'toTaste' || unit === 'pinch'
}

/** toTaste still means buy it — house defaults for common aromatics. */
function shoppableFromLoose(
  name: string,
  unit: IngredientUnit,
): { name: string; qty: number; unit: IngredientUnit } | null {
  if (!isLooseUnit(unit)) return null
  const n = normalizeName(name)
  if (n === 'garlic' || n.startsWith('garlic ')) {
    return { name: 'Garlic', qty: 2, unit: 'clove' }
  }
  return null
}

/** Weight or volume of 1 tsp, for items some recipes spoon and others weigh. */
const TSP_AMOUNT: Record<string, number> = {
  'olive oil': 5,
  honey: 7,
  sugar: 4,
  'brown sugar': 4,
  cornflour: 3,
  'plain flour': 3,
  'dijon mustard': 5,
}

/** One line per item: spoons join the weighed line when both exist. */
function mergeSpoonsIntoWeighed(map: Map<string, ShopLine>) {
  for (const [name, perTsp] of Object.entries(TSP_AMOUNT)) {
    const spoons = map.get(`${name}::tsp`)
    const weighed = map.get(`${name}::g`) ?? map.get(`${name}::ml`)
    if (!spoons || !weighed) continue
    weighed.qty = (weighed.qty ?? 0) + (spoons.qty ?? 0) * perTsp
    weighed.fromMeals = [...new Set([...weighed.fromMeals, ...spoons.fromMeals])]
    map.delete(spoons.key)
  }
}

function lineKey(name: string, unit: IngredientUnit): string {
  if (isLooseUnit(unit)) return `${normalizeName(name)}::loose`
  return `${normalizeName(name)}::${unit}`
}

function findCountableSameName(
  map: Map<string, ShopLine>,
  name: string,
): ShopLine | undefined {
  const n = normalizeName(name)
  for (const line of map.values()) {
    if (normalizeName(line.name) === n && !isLooseUnit(line.unit)) {
      return line
    }
  }
  return undefined
}

function addIngredient(
  map: Map<string, ShopLine>,
  name: string,
  qty: number | null,
  unit: IngredientUnit,
  sourceLabel: string,
) {
  // Spoons share one line however each recipe measures them
  if (unit === 'tbsp') {
    addIngredient(map, name, qty === null ? null : qty * 3, 'tsp', sourceLabel)
    return
  }

  // "Garlic, to taste" → still garlic: shop as cloves and merge with measured garlic
  const fromLoose = shoppableFromLoose(name, unit)
  if (fromLoose) {
    addIngredient(map, fromLoose.name, fromLoose.qty, fromLoose.unit, sourceLabel)
    return
  }

  if (isLooseUnit(unit)) {
    const countable = findCountableSameName(map, name)
    if (countable) {
      if (!countable.fromMeals.includes(sourceLabel)) {
        countable.fromMeals.push(sourceLabel)
      }
      return
    }
  }

  const key = lineKey(name, unit)
  const looseKey = `${normalizeName(name)}::loose`

  // Countable line absorbs a prior loose same-name row
  if (!isLooseUnit(unit) && map.has(looseKey)) {
    const loose = map.get(looseKey)!
    map.delete(looseKey)
    const cooks = [...loose.fromMeals]
    if (!cooks.includes(sourceLabel)) cooks.push(sourceLabel)
    map.set(key, {
      key,
      name,
      qty,
      unit,
      fromMeals: cooks,
    })
    return
  }

  const existing = map.get(key)
  if (existing) {
    if (existing.qty !== null && qty !== null) {
      existing.qty += qty
    } else if (existing.qty === null && qty !== null) {
      existing.qty = qty
      existing.unit = unit
    }
    if (!existing.fromMeals.includes(sourceLabel)) {
      existing.fromMeals.push(sourceLabel)
    }
  } else {
    map.set(key, {
      key,
      name,
      qty,
      unit,
      fromMeals: [sourceLabel],
    })
  }
}

function addScaled(
  map: Map<string, ShopLine>,
  ing: Ingredient,
  basePortions: number,
  portions: number,
  sourceLabel: string,
) {
  const qty = amountUsed(ing, basePortions, portions)
  addIngredient(map, ing.name, qty, ing.unit, sourceLabel)
  const line = map.get(lineKey(ing.name, ing.unit))
  if (ing.juiceOnly && line && qty !== null) {
    line.juiceTbsp = (line.juiceTbsp ?? 0) + juiceTbsp(ing.name, qty)
  }
}

export function buildShopLines(
  slots: MealSlot[],
  recipes: EffectiveRecipe[],
  mealLabels: Record<string, string>,
  extras: ShopExtra[] = [],
  sauces: ShopSauceAdd[] = [],
): ShopLine[] {
  const map = new Map<string, ShopLine>()

  for (const slot of slots) {
    if (!slot.recipeId) continue
    const recipe = recipes.find((r) => r.id === slot.recipeId)
    if (!recipe || isSauceRecipe(recipe)) continue
    const mealLabel = mealLabels[slot.cookId] ?? slot.cookId

    for (const ing of recipe.ingredients) {
      addScaled(map, ing, recipe.basePortions, slot.portions, mealLabel)
    }

    const side = selectedCarbSide(recipe, slot.carbSideId)
    if (side) {
      const sideLabel = `${mealLabel} · ${side.label}`
      for (const ing of side.ingredients) {
        addScaled(map, ing, recipe.basePortions, slot.portions, sideLabel)
      }
    }
  }

  for (const add of sauces) {
    const recipe = recipes.find((r) => r.id === add.recipeId)
    if (!recipe || !isSauceRecipe(recipe)) continue
    const label = recipe.title
    const portions = add.portions > 0 ? add.portions : recipe.basePortions
    for (const ing of recipe.ingredients) {
      addScaled(map, ing, recipe.basePortions, portions, label)
    }
  }

  mergeSpoonsIntoWeighed(map)

  const lines = [...map.values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  )

  for (const extra of extras) {
    lines.push({
      key: extraKey(extra.id),
      name: extra.label,
      qty: null,
      unit: 'each',
      fromMeals: [],
      isExtra: true,
      extraId: extra.id,
    })
  }

  return lines
}
