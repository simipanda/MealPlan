import type { CarbSideOption, Recipe, UnitSystem } from '../types'
import { IngredientLine } from './IngredientLine'

/** Recipe ingredients plus the chosen side carb, scaled to the same portions. */
export function IngredientList({
  recipe,
  side,
  targetPortions,
  unitSystem,
  large,
}: {
  recipe: Pick<Recipe, 'ingredients' | 'basePortions'>
  side: CarbSideOption | null
  targetPortions: number
  unitSystem: UnitSystem
  large?: boolean
}) {
  const line = (ingredient: Recipe['ingredients'][number]) => (
    <IngredientLine
      key={`${ingredient.name}-${ingredient.unit}`}
      ingredient={ingredient}
      basePortions={recipe.basePortions}
      targetPortions={targetPortions}
      unitSystem={unitSystem}
      large={large}
    />
  )
  return (
    <>
      <ul>{recipe.ingredients.map(line)}</ul>
      {side && (
        <>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Side carb
          </p>
          <ul>{side.ingredients.map(line)}</ul>
        </>
      )}
    </>
  )
}
