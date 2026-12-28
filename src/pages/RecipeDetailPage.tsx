import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { CarbSidePicker } from '../components/CarbSidePicker'
import { CookTimeBadge } from '../components/CookTimeBadge'
import { IngredientList } from '../components/IngredientList'
import { IndulgenceBadge } from '../components/IndulgenceBadge'
import { MacroPanel } from '../components/MacroPanel'
import { MIN_PORTIONS } from '../lib/coverage'
import { plateIndulgence } from '../lib/macros'
import { selectedCarbSide } from '../lib/carbSides'
import { scaleMethodStep } from '../lib/method'
import { OtherMeatsBadge } from '../components/OtherMeatsBadge'
import { ProteinBadge } from '../components/ProteinBadge'
import { RecipeThumb } from '../components/RecipeThumb'
import { SourceRecipeLink } from '../components/SourceRecipeLink'
import { StarRating } from '../components/StarRating'
import { Stepper } from '../components/Stepper'
import { TrialBadge } from '../components/TrialBadge'
import { useApp } from '../context/AppContext'
import { CUISINE_LABELS } from '../data/cuisines'
import { isSauceRecipe } from '../lib/recipes'
import {
  proteinChoiceLabel,
  proteinChoices,
} from '../lib/proteinSwap'
import type { CookTag, Indulgence } from '../types'

interface LocationState {
  from?: string
  fromLabel?: string
}

export function RecipeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const navState = (location.state as LocationState | null) ?? null
  const {
    getRecipe,
    prefs,
    setUnitSystem,
    updateTags,
    cookName,
    household,
    weekPlan,
    setSlot,
    setSlotPortions,
    shop,
    addSauceToShop,
    removeSauceFromShop,
  } = useApp()
  const [editingTags, setEditingTags] = useState(false)
  /** Portions and side while browsing a recipe that is not on the plan. */
  const [previewPortions, setPreviewPortions] = useState<number | null>(null)
  const [previewSideId, setPreviewSideId] = useState<string | null>(null)
  const recipe = getRecipe(id ?? null)
  const sauceOnShop = Boolean(
    recipe &&
      shop.sauces.some((s) => s.recipeId === recipe.id),
  )

  function goBack() {
    if (navState?.from) {
      navigate(navState.from)
      return
    }
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/')
  }

  const backLabel = navState?.fromLabel
    ? `← ${navState.fromLabel}`
    : '← Back'

  const planSlot = useMemo(
    () => weekPlan.slots.find((s) => s.recipeId === recipe?.id),
    [weekPlan.slots, recipe?.id],
  )

  if (!recipe) {
    return (
      <div className="space-y-3">
        <p>Recipe not found.</p>
        <button type="button" onClick={goBack} className="text-forest underline">
          {backLabel}
        </button>
      </div>
    )
  }

  const targetPortions =
    planSlot?.portions ?? previewPortions ?? recipe.basePortions
  const carbSideId = planSlot ? planSlot.carbSideId : previewSideId
  const scaledForPlan = Boolean(planSlot)
  const cookLabel =
    recipe.cookTag === 'either'
      ? 'Either'
      : cookName(recipe.cookTag)

  return (
    <div className="space-y-5 pb-8">
      <button
        type="button"
        onClick={goBack}
        className="text-sm font-semibold text-forest"
      >
        {backLabel}
      </button>

      <RecipeThumb
        title={recipe.title}
        protein={recipe.protein}
        image={recipe.image}
        size="lg"
      />
      {recipe.imageCredit && (
        <p className="!mt-1 text-right text-[11px] text-ink-muted">
          <a
            href={recipe.imageCredit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Photo: {recipe.imageCredit.text}
          </a>
        </p>
      )}

      <header>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="font-display text-3xl text-ink">{recipe.title}</h1>
          <SourceRecipeLink url={recipe.sourceUrl} />
        </div>
        <div className="mt-2">
          <StarRating
            value={recipe.rating}
            onChange={(rating) =>
              updateTags(recipe.id, { rating: rating ?? 0 })
            }
          />
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          {scaledForPlan ? (
            <>
              This week:{' '}
              <strong className="text-ink">{targetPortions} portions</strong>
              <span className="text-ink-muted">
                {' '}
                (recipe base {recipe.basePortions}
                {planSlot ? ` · ${cookName(planSlot.cookId)}` : ''})
              </span>
            </>
          ) : (
            <>Base {recipe.basePortions} portions</>
          )}
        </p>
        {recipe.carbSideOptions && recipe.carbSideOptions.length > 0 && (
          <div className="mt-3 rounded-2xl border border-line bg-card/80 p-3">
            <CarbSidePicker
              options={recipe.carbSideOptions}
              value={carbSideId}
              onChange={(id) =>
                planSlot
                  ? setSlot(planSlot.id, { carbSideId: id })
                  : setPreviewSideId(id)
              }
              hint={
                planSlot
                  ? undefined
                  : 'Updates the amounts and calories below.'
              }
            />
          </div>
        )}
        <div className="mt-3">
          <MacroPanel
            recipe={recipe}
            carbSideId={carbSideId}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isSauceRecipe(recipe) && (
            <span className="rounded-full bg-clay/15 px-2.5 py-1 text-xs font-semibold text-clay">
              Dressing / sauce
            </span>
          )}
          <TrialBadge trial={recipe.trial} />
          <ProteinBadge protein={recipe.protein} size="md" />
          <OtherMeatsBadge recipe={recipe} />
          <span className="rounded-full bg-cream-dark px-2.5 py-1 text-xs font-semibold text-ink-muted">
            {CUISINE_LABELS[recipe.cuisine]}
          </span>
          <CookTimeBadge
            totalMinutes={recipe.totalMinutes}
            ahead={recipe.ahead}
            size="md"
            showBand
          />
          <span className="rounded-full bg-cream-dark px-2.5 py-1 text-xs font-semibold text-ink-muted">
            {cookLabel}
          </span>
          <IndulgenceBadge indulgence={plateIndulgence(recipe, carbSideId)} size="md" />
          {recipe.kidFriendly && (
            <span className="rounded-full bg-cream-dark px-2.5 py-1 text-xs font-semibold text-ink-muted">
              Kid-friendly
            </span>
          )}
          <button
            type="button"
            onClick={() => setEditingTags((v) => !v)}
            className="rounded-full border border-line bg-card px-3 py-1 text-xs font-bold text-forest"
          >
            {editingTags ? 'Done' : 'Edit tags'}
          </button>
        </div>
        {recipe.trial && (
          <p className="mt-3 text-sm text-ink-muted">
            <strong className="text-ink">On trial:</strong> a suggested recipe
            we haven’t cooked and approved yet. Taste as you go.
          </p>
        )}
        {recipe.ahead && (
          <p className="mt-3 text-sm text-ink-muted">
            <strong className="text-ink">Before you cook:</strong>{' '}
            {recipe.ahead.label} for {recipe.ahead.minutes} minutes. Even better:{' '}
            {recipe.ahead.best}, but that’s optional.
          </p>
        )}
        {proteinChoices(recipe).length > 1 && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-semibold text-ink-muted">
              Meat this time
            </p>
            <div className="flex flex-wrap gap-2">
              {proteinChoices(recipe).map((p) => {
                const active = recipe.protein === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => updateTags(recipe.id, { protein: p })}
                    className={[
                      'rounded-full px-3 py-1.5 text-xs font-bold',
                      active
                        ? 'bg-forest text-cream'
                        : 'border border-line bg-card text-ink',
                    ].join(' ')}
                  >
                    {proteinChoiceLabel(recipe, p)}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              Same amounts — swap which meat you buy. Calories and protein
              update too. Used for once-per-week
              protein rules.
            </p>
          </div>
        )}
      </header>

      {editingTags && (
        <section className="rounded-2xl border border-forest/25 bg-card p-4">
          <h2 className="mb-1 font-display text-lg">Edit tags</h2>
          <p className="mb-3 text-xs text-ink-muted">
            {proteinChoices(recipe).length > 1
              ? 'Meat swap is above. Other tags stay on this device.'
              : 'Tags stay on this device. Meat swaps are set per recipe when they make sense.'}
          </p>
          <label className="mb-3 block text-sm">
            <span className="mb-1 block font-semibold text-ink-muted">Cook</span>
            <select
              className="w-full rounded-xl border border-line bg-cream px-3 py-2"
              value={recipe.cookTag}
              onChange={(e) =>
                updateTags(recipe.id, { cookTag: e.target.value as CookTag })
              }
            >
              <option value="cook1">{household.cooks[0].name}</option>
              <option value="cook2">{household.cooks[1].name}</option>
              <option value="either">Either</option>
            </select>
          </label>
          <label className="mb-3 block text-sm">
            <span className="mb-1 block font-semibold text-ink-muted">
              Indulgence
            </span>
            <select
              className="w-full rounded-xl border border-line bg-cream px-3 py-2"
              value={plateIndulgence(recipe, carbSideId)}
              onChange={(e) =>
                updateTags(recipe.id, {
                  indulgence: e.target.value as Indulgence,
                })
              }
            >
              <option value="light">Light (~under 500 kcal)</option>
              <option value="medium">Medium (~500–650 kcal)</option>
              <option value="rich">Rich (~over 650 kcal)</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={recipe.kidFriendly}
              onChange={(e) =>
                updateTags(recipe.id, { kidFriendly: e.target.checked })
              }
            />
            Kid-friendly
          </label>
        </section>
      )}

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4">
        <span className="font-display text-lg">Portions</span>
        <Stepper
          label="portions"
          value={targetPortions}
          min={MIN_PORTIONS}
          onChange={(n) =>
            planSlot ? setSlotPortions(planSlot.id, n) : setPreviewPortions(n)
          }
        />
      </div>

      <section className="rounded-2xl border border-line bg-card p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg">Ingredients</h2>
            {scaledForPlan && (
              <p className="text-xs text-ink-muted">
                Changing portions here updates this week’s plan
              </p>
            )}
          </div>
          <button
            type="button"
            className="shrink-0 rounded-full bg-cream-dark px-3 py-1 text-xs font-bold"
            onClick={() =>
              setUnitSystem(prefs.unitSystem === 'metric' ? 'us' : 'metric')
            }
          >
            {prefs.unitSystem === 'metric' ? 'UK metric' : 'US cups'}
          </button>
        </div>
        <IngredientList
          recipe={recipe}
          side={selectedCarbSide(recipe, carbSideId)}
          targetPortions={targetPortions}
          unitSystem={prefs.unitSystem}
        />
      </section>

      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-2 font-display text-lg">Method</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
          {recipe.method.map((step) => (
            <li key={step}>
              {scaleMethodStep(
                step,
                recipe.ingredients,
                recipe.basePortions,
                targetPortions,
                prefs.unitSystem,
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4">
        <label className="block">
          <span className="font-display text-lg">Your notes</span>
          <span className="mb-2 block text-xs text-ink-muted">
            Shown in cook mode. Send them all from Settings to have the recipes
            changed for good.
          </span>
          <textarea
            rows={3}
            value={recipe.note}
            onChange={(e) => updateTags(recipe.id, { note: e.target.value })}
            placeholder="e.g. Less chilli next time"
            className="w-full rounded-xl border border-line bg-cream px-3 py-2 text-base"
          />
        </label>
      </section>

      {isSauceRecipe(recipe) && (
        <div className="space-y-2">
          {sauceOnShop ? (
            <button
              type="button"
              onClick={() => removeSauceFromShop(recipe.id)}
              className="block w-full rounded-2xl border border-line py-3 text-center font-bold text-ink"
            >
              Remove from this week’s shop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addSauceToShop(recipe.id, targetPortions)}
              className="block w-full rounded-2xl bg-forest py-3 text-center font-bold text-cream"
            >
              Add ingredients to this week’s shop
            </button>
          )}
          <p className="text-center text-xs text-ink-muted">
            Adds {targetPortions} portions. Not added to the meal plan.
          </p>
          <Link
            to="/shop"
            className="block text-center text-sm font-semibold text-forest"
          >
            Open shop →
          </Link>
        </div>
      )}

      {planSlot && !isSauceRecipe(recipe) && (
        <Link
          to={`/cook/${planSlot.id}`}
          className="block rounded-2xl bg-forest py-3 text-center font-bold text-cream"
        >
          Open cook mode · {targetPortions} portions
        </Link>
      )}
    </div>
  )
}
