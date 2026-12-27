import type { Ingredient, IngredientUnit, UnitSystem } from '../types'
import { formatIngredientAmount, isPlural, juiceTbsp, scaleQty } from './units'

/**
 * Method steps carry amounts as references so they follow the portion count:
 * `{rice}` all of that ingredient, `{oil*1/2}` part of it,
 * `{lemon:juice}` the bottled juice that replaces it,
 * `{300ml}` an amount that is not shopped for (e.g. water).
 * `[s]` after a noun appears when the amount before it is more than one.
 */
const REFERENCE = /\{([^{}]+)\}|\[(e?s)\]/g
const LITERAL = /^([\d.]+)(ml|g|tsp|tbsp)$/

function parseShare(share: string | undefined): number {
  if (!share) return 1
  const [top, bottom = '1'] = share.split('/')
  return Number(top) / Number(bottom)
}

function resolveReference(reference: string, ingredients: Ingredient[]): Ingredient {
  const literal = LITERAL.exec(reference)
  if (literal) {
    return {
      name: 'Water',
      qty: Number(literal[1]),
      unit: literal[2] as IngredientUnit,
    }
  }
  if (reference.endsWith(':juice')) {
    const fruit = resolveReference(reference.replace(':juice', ''), ingredients)
    const qty = juiceTbsp(fruit.name, fruit.qty ?? 0)
    return { name: `${fruit.name} juice`, qty, unit: 'tbsp' }
  }
  const [key, share] = reference.split('*')
  const ingredient = ingredients.find((i) => i.key === key)
  const fraction = parseShare(share)
  if (!ingredient || ingredient.qty === null || !(fraction > 0)) {
    throw new Error(`Method refers to "${reference}", which has no amount`)
  }
  return {
    ...ingredient,
    qty: ingredient.qty * fraction,
  }
}

export function scaleMethodStep(
  step: string,
  ingredients: Ingredient[],
  basePortions: number,
  targetPortions: number,
  unitSystem: UnitSystem,
): string {
  let lastCount = 1
  return step.replace(
    REFERENCE,
    (_match, reference: string | undefined, pluralEnding: string) => {
      if (reference === undefined) return isPlural(lastCount) ? pluralEnding : ''
      const ingredient = resolveReference(reference, ingredients)
      const scaled = scaleQty(ingredient.qty, basePortions, targetPortions) ?? 0
      lastCount = ingredient.whole ? Math.round(scaled) : scaled
      return formatIngredientAmount(
        ingredient,
        basePortions,
        targetPortions,
        unitSystem,
      ).primary
    },
  )
}
