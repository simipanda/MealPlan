import type {
  EffectiveRecipe,
  Recipe,
  RecipeCatalog,
  RecipeTagOverlay,
} from '../types'
import { ingredientsForProtein, proteinChoices } from './proteinSwap'

export function recipeCatalog(recipe: Pick<Recipe, 'catalog'>): RecipeCatalog {
  return recipe.catalog ?? 'meal'
}

/** Dinners that may appear on the week plan / randomise. */
export function isMealRecipe(recipe: Pick<Recipe, 'catalog'>): boolean {
  return recipeCatalog(recipe) === 'meal'
}

/** Dressings, sauces, condiments — book only, never planned. */
export function isSauceRecipe(recipe: Pick<Recipe, 'catalog'>): boolean {
  return recipeCatalog(recipe) === 'sauce'
}

function clampRating(rating: number | undefined): number | null {
  if (rating == null || rating <= 0) return null
  return Math.min(5, Math.max(1, Math.round(rating)))
}

export function mergeRecipe(
  recipe: Recipe,
  overlay?: RecipeTagOverlay,
): EffectiveRecipe {
  // Ignore a saved swap the recipe no longer offers
  const swap = overlay?.protein
  const activeProtein =
    swap && proteinChoices(recipe).includes(swap) ? swap : recipe.protein
  const ingredients = ingredientsForProtein(
    recipe.ingredients,
    recipe,
    activeProtein,
  )
  const swapMacros = recipe.proteinMacros?.[activeProtein]
  return {
    ...recipe,
    ...swapMacros,
    catalog: recipeCatalog(recipe),
    cookTag: overlay?.cookTag ?? recipe.cookTag,
    protein: activeProtein,
    baseProtein: recipe.protein,
    indulgence: overlay?.indulgence ?? swapMacros?.indulgence ?? recipe.indulgence,
    indulgenceEdited: overlay?.indulgence !== undefined,
    kidFriendly: overlay?.kidFriendly ?? recipe.kidFriendly,
    rating: clampRating(overlay?.rating),
    note: overlay?.note ?? '',
    ingredients,
  }
}

export function mergeAllRecipes(
  recipes: Recipe[],
  overlays: Record<string, RecipeTagOverlay>,
): EffectiveRecipe[] {
  return recipes.map((r) => mergeRecipe(r, overlays[r.id]))
}

export async function loadRecipes(baseUrl: string): Promise<Recipe[]> {
  const url = `${baseUrl}recipes.json`.replace(/([^:]\/)\/+/g, '$1')
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Failed to load recipes.json (${res.status})`)
  }
  const data = (await res.json()) as Recipe[]
  if (!Array.isArray(data)) {
    throw new Error('recipes.json must be an array')
  }
  return data
}
