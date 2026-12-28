import type { EffectiveRecipe } from '../types'

/** Every noted recipe as one message, with ids so the book can be edited. */
export function notesMessage(recipes: EffectiveRecipe[]): string | null {
  const noted = recipes.filter((r) => r.note?.trim())
  if (noted.length === 0) return null
  const blocks = noted.map((r) =>
    [
      `*${r.title}* (${r.id})`,
      ...(r.rating ? [`Rating: ${r.rating}/5`] : []),
      ...(r.trial ? ['On trial'] : []),
      r.note!.trim(),
    ].join('\n'),
  )
  return ['*MealPlan recipe notes*', ...blocks].join('\n\n')
}
