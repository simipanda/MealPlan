import type { Ingredient, IngredientUnit, UnitSystem } from '../types'

export interface FormattedAmount {
  primary: string
  secondary: string | null
}

const US_CUP_ML = 240
const OZ_G = 28.3495
/** Standard UK tin. */
const TIN_SIZE = 400
const DRAINED_TIN_G = 240

/** Juice in one fruit. */
const JUICE_TBSP: Record<string, number> = { lemon: 3, lime: 2 }

const FRACTIONS: [number, string][] = [
  [0, ''],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [1, ''],
]

function roundNice(n: number): number {
  if (n >= 100) return Math.round(n)
  if (n >= 10) return Math.round(n * 10) / 10
  return Math.round(n * 100) / 100
}

function formatNumber(n: number): string {
  return String(roundNice(n))
}

function nearestFraction(n: number): { whole: number; value: number; glyph: string } {
  const whole = Math.floor(n)
  const rest = n - whole
  const [value, glyph] = FRACTIONS.reduce((best, option) =>
    Math.abs(option[0] - rest) < Math.abs(best[0] - rest) ? option : best,
  )
  return { whole: whole + (value === 1 ? 1 : 0), value: value === 1 ? 0 : value, glyph }
}

/** Nearest kitchen fraction: 1.5 → 1½. Never rounds a real amount to nothing. */
function formatFraction(n: number): string {
  const { whole, glyph } = nearestFraction(n)
  if (whole === 0) return glyph || '¼'
  return `${whole}${glyph}`
}

/** Whether the amount as shown is more than one: 1.1 onions shows as "1 onion". */
export function isPlural(count: number): boolean {
  const { whole, value } = nearestFraction(count)
  return whole + value > 1
}

/** Grams and millilitres to what a kitchen scale or jug can show. */
function formatMeasure(n: number): string {
  if (n >= 50) return String(Math.round(n / 5) * 5)
  if (n >= 1) return String(Math.round(n))
  return formatNumber(n)
}

function formatSpoons(tsp: number): string {
  if (tsp < 0.09) return 'pinch'
  if (tsp < 0.19) return '⅛ tsp'
  if (tsp < 2.9) return `${formatFraction(tsp)} tsp`
  const halves = Math.round(tsp * 2) / 2
  const tbsp = Math.floor(halves / 3)
  const rest = halves - tbsp * 3
  if (rest === 0) return `${tbsp} tbsp`
  if (rest === 1.5) return `${tbsp}½ tbsp`
  return `${tbsp} tbsp + ${formatFraction(rest)} tsp`
}

function plural(count: number, noun: string): string {
  return isPlural(count) ? `${noun}s` : noun
}

function toUsCups(ml: number): string {
  const cups = ml / US_CUP_ML
  if (cups >= 0.9) return `${formatNumber(cups)} cup${cups >= 1.05 ? 's' : ''}`
  return formatSpoons(ml / 5)
}

/** Beans and chickpeas are weighed drained, unless they come in a sauce. */
function isDrained(name: string): boolean {
  return /\b(chickpeas|beans)\b/i.test(name) && !/\bsauce\b/i.test(name)
}

function tinAmount(name: string, qty: number): FormattedAmount {
  const drained = isDrained(name)
  const unit = /\bmilk\b/i.test(name) ? 'ml' : 'g'
  const tins = `${formatFraction(qty)} ${plural(qty, 'tin')}`
  const measure = `${formatMeasure(qty * (drained ? DRAINED_TIN_G : TIN_SIZE))}${unit}`
  if (isWholeNumber(qty)) {
    return { primary: tins, secondary: drained ? `${measure} drained` : measure }
  }
  return { primary: measure, secondary: drained ? `${tins}, drained` : tins }
}

function isWholeNumber(n: number): boolean {
  return Math.abs(n - Math.round(n)) < 0.01
}

/** Scale a canonical metric ingredient qty by portions / basePortions. */
export function scaleQty(
  qty: number | null,
  basePortions: number,
  targetPortions: number,
): number | null {
  if (qty === null) return null
  if (basePortions <= 0) return qty
  return (qty * targetPortions) / basePortions
}

/** Amount one meal really uses: whole items (eggs, bay leaves) cannot be split. */
export function amountUsed(
  ingredient: Pick<Ingredient, 'qty' | 'whole'>,
  basePortions: number,
  targetPortions: number,
): number | null {
  const qty = scaleQty(ingredient.qty, basePortions, targetPortions)
  return qty !== null && ingredient.whole ? Math.max(1, Math.round(qty)) : qty
}

/** Tablespoons of bottled juice that replace this much fresh fruit. */
export function juiceTbsp(fruit: string, qty: number): number {
  return qty * (JUICE_TBSP[fruit.toLowerCase()] ?? 0)
}

/** The other way to buy it: bottled for fresh fruit, fresh for bottled juice. */
function juiceAlternative(ingredient: Ingredient, qty: number): string | null {
  if (ingredient.juiceOnly) {
    return `or ${formatSpoons(juiceTbsp(ingredient.name, qty) * 3)} juice`
  }
  const fruit = /^(lemon|lime) juice$/i.exec(ingredient.name)?.[1]?.toLowerCase()
  if (!fruit || (ingredient.unit !== 'tbsp' && ingredient.unit !== 'tsp')) return null
  const tbsp = ingredient.unit === 'tbsp' ? qty : qty / 3
  const count = tbsp / JUICE_TBSP[fruit]!
  return `or ${formatFraction(count)} ${plural(count, fruit)}`
}

const WHITE_SAUCE = 'White lasagne sauce (jar)'
const JAR_G = 440
const LARGE_JAR_G = 655

/** Jars of white sauce to buy: the normal size, or one large if that covers it. */
function whiteSauceJars(qty: number): string {
  const jars = Math.ceil(qty / JAR_G - 0.01)
  const normal = `${jars} × ${JAR_G}g ${plural(jars, 'jar')}`
  const largeCovers = jars > 1 && qty <= LARGE_JAR_G + 1
  return largeCovers ? `${normal} or 1 × ${LARGE_JAR_G}g` : normal
}

function formatQty(
  name: string,
  qty: number,
  unit: IngredientUnit,
  unitSystem: UnitSystem,
): FormattedAmount {
  switch (unit) {
    case 'g':
    case 'ml': {
      const metric = `${formatMeasure(qty)}${unit}`
      const us = unit === 'g' ? `${formatNumber(qty / OZ_G)} oz` : toUsCups(qty)
      return unitSystem === 'metric'
        ? { primary: metric, secondary: us }
        : { primary: us, secondary: metric }
    }
    case 'tsp':
      return { primary: formatSpoons(qty), secondary: null }
    case 'tbsp':
      return { primary: formatSpoons(qty * 3), secondary: null }
    case 'tin':
      return tinAmount(name, qty)
    case 'each':
      return {
        primary: formatFraction(qty),
        secondary: null,
      }
    case 'clove':
      return {
        primary: `${formatFraction(qty)} ${plural(qty, 'clove')}`,
        secondary: null,
      }
    case 'pinch':
      return {
        primary: `${formatFraction(qty)} ${isPlural(qty) ? 'pinches' : 'pinch'}`,
        secondary: null,
      }
    case 'toTaste':
      return { primary: 'to taste', secondary: null }
  }
}

export function formatIngredientAmount(
  ingredient: Ingredient,
  basePortions: number,
  targetPortions: number,
  unitSystem: UnitSystem,
): FormattedAmount {
  const scaled = amountUsed(ingredient, basePortions, targetPortions)
  if (scaled === null) {
    return {
      primary: ingredient.unit === 'pinch' ? 'pinch' : 'to taste',
      secondary: null,
    }
  }
  const formatted = formatQty(ingredient.name, scaled, ingredient.unit, unitSystem)
  const alternative =
    ingredient.name === WHITE_SAUCE
      ? whiteSauceJars(scaled)
      : juiceAlternative(ingredient, scaled)
  return alternative ? { ...formatted, secondary: alternative } : formatted
}

/** Shop amounts: tins, cloves and loose items round up to what you can buy. */
export function formatShopAmount(
  line: Pick<Ingredient, 'name' | 'qty' | 'unit'> & { juiceTbsp?: number },
  unitSystem: UnitSystem,
): FormattedAmount {
  const { name, qty, unit } = line
  if (qty === null || (unit !== 'tin' && unit !== 'each' && unit !== 'clove')) {
    return formatIngredientAmount(line, 1, 1, unitSystem)
  }
  const buy = isWholeNumber(qty) ? Math.round(qty) : Math.ceil(qty)
  const { primary } = formatQty(name, buy, unit, unitSystem)
  const notes: string[] = []
  if (!isWholeNumber(qty)) notes.push(`uses ${formatFraction(qty)}`)
  if (line.juiceTbsp) {
    notes.push(`${formatSpoons(line.juiceTbsp * 3)} juice can be bottled`)
  }
  return { primary, secondary: notes.join(', ') || null }
}

export function formatAmountLine(formatted: FormattedAmount): string {
  if (formatted.secondary) {
    return `${formatted.primary} (${formatted.secondary})`
  }
  return formatted.primary
}
