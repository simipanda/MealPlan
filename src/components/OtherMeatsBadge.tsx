import { PROTEIN_LABELS } from '../data/proteinIcons'
import { otherMeats } from '../lib/proteinSwap'
import type { Recipe } from '../types'

/** Flags a second meat, e.g. "+ Pork" on chicken with prosciutto. */
export function OtherMeatsBadge({
  recipe,
}: {
  recipe: Pick<Recipe, 'protein' | 'ingredients'>
}) {
  return otherMeats(recipe).map((protein) => (
    <span
      key={protein}
      className="rounded-full bg-clay/15 px-2 py-0.5 text-[11px] font-semibold text-clay"
      title={`Also contains ${PROTEIN_LABELS[protein].toLowerCase()}`}
    >
      + {PROTEIN_LABELS[protein]}
    </span>
  ))
}
