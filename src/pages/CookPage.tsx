import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { IngredientList } from '../components/IngredientList'
import { SourceRecipeLink } from '../components/SourceRecipeLink'
import { TrialBadge } from '../components/TrialBadge'
import { useApp } from '../context/AppContext'
import { selectedCarbSide } from '../lib/carbSides'
import { scaleMethodStep } from '../lib/method'
import { loadCooking, saveCooking } from '../lib/storage'
import { useScreenOn } from '../lib/useScreenOn'

export function CookPage() {
  const { slotId } = useParams()
  const { weekPlan, getRecipe, prefs, setUnitSystem, cookName } = useApp()
  const slot = weekPlan.slots.find((s) => s.id === slotId)
  const recipe = getRecipe(slot?.recipeId ?? null)
  const screenOn = useScreenOn()
  const [cooking, setCooking] = useState(loadCooking)
  const mealKey = `${weekPlan.weekId}/${slot?.id}/${recipe?.id}`
  const done = cooking[mealKey] ?? []

  function setDone(steps: number[]) {
    // Only this week's meals are worth remembering
    const thisWeek = Object.entries(cooking).filter(([key]) =>
      key.startsWith(`${weekPlan.weekId}/`),
    )
    const next = { ...Object.fromEntries(thisWeek), [mealKey]: steps }
    setCooking(next)
    saveCooking(next)
  }

  if (!slot || !recipe) {
    return (
      <div className="space-y-3">
        <p>No recipe assigned for this meal yet.</p>
        <Link to="/" className="text-forest underline">
          Back to plan
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-8">
      <Link to="/" className="text-sm font-semibold text-forest">
        ← Plan
      </Link>

      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-clay">
          Cook mode · {cookName(slot.cookId)} · {slot.portions} portions
        </p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
          <h1 className="font-display text-3xl text-ink">{recipe.title}</h1>
          <SourceRecipeLink url={recipe.sourceUrl} />
          <TrialBadge trial={recipe.trial} />
        </div>
        {screenOn && (
          <p className="mt-1 text-xs text-ink-muted">
            Your screen stays on while this page is open.
          </p>
        )}
      </header>

      {recipe.note?.trim() && (
        <section className="rounded-2xl border border-clay/40 bg-clay/10 p-4">
          <h2 className="font-display text-lg text-clay">Your note</h2>
          <p className="whitespace-pre-wrap text-base">{recipe.note}</p>
        </section>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setUnitSystem('metric')}
          className={[
            'flex-1 rounded-xl py-2 text-sm font-bold',
            prefs.unitSystem === 'metric'
              ? 'bg-forest text-cream'
              : 'bg-cream-dark text-ink-muted',
          ].join(' ')}
        >
          UK metric
        </button>
        <button
          type="button"
          onClick={() => setUnitSystem('us')}
          className={[
            'flex-1 rounded-xl py-2 text-sm font-bold',
            prefs.unitSystem === 'us'
              ? 'bg-forest text-cream'
              : 'bg-cream-dark text-ink-muted',
          ].join(' ')}
        >
          US cups
        </button>
      </div>
      <p className="text-xs text-ink-muted">
        Primary unit follows the toggle; the other system stays in brackets for
        fast measuring.
      </p>

      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-2 font-display text-xl">Ingredients</h2>
        <IngredientList
          recipe={recipe}
          side={selectedCarbSide(recipe, slot.carbSideId)}
          targetPortions={slot.portions}
          unitSystem={prefs.unitSystem}
          large
        />
      </section>

      <section className="rounded-2xl border border-line bg-card p-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="font-display text-xl">Method</h2>
          {done.length > 0 && (
            <button
              type="button"
              onClick={() => setDone([])}
              className="px-2 py-1 text-xs font-semibold text-clay"
            >
              Start again
            </button>
          )}
        </div>
        <p className="mb-3 text-xs text-ink-muted">Tap a step when it’s done.</p>
        <ol className="space-y-4">
          {recipe.method.map((step, i) => (
            <li key={step}>
              <button
                type="button"
                aria-pressed={done.includes(i)}
                onClick={() =>
                  setDone(
                    done.includes(i) ? done.filter((d) => d !== i) : [...done, i],
                  )
                }
                className={[
                  'flex w-full gap-3 text-left',
                  done.includes(i) ? 'opacity-40' : '',
                ].join(' ')}
              >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-cream">
                {done.includes(i) ? '✓' : i + 1}
              </span>
              <p className="pt-1 text-base leading-relaxed">
                {scaleMethodStep(
                  step,
                  recipe.ingredients,
                  recipe.basePortions,
                  slot.portions,
                  prefs.unitSystem,
                )}
              </p>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
