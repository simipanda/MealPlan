import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatAmountLine, formatShopAmount } from '../lib/units'
import { isSauceRecipe } from '../lib/recipes'
import { isCupboardItem } from '../data/aisles'
import { shareText } from '../lib/share'
import {
  buildShopLines,
  groupShopLines,
  isTicked,
  shopMessage,
  type ShopLine,
} from '../lib/shop'
import { orderedSlots, planStartDay, startsInFuture } from '../lib/week'
import { useApp } from '../context/AppContext'

export function ShopPage() {
  const {
    weekPlan,
    recipes,
    cookName,
    shop,
    setTicked,
    setRestock,
    addExtra,
    removeExtra,
    addSauceToShop,
    removeSauceFromShop,
    clearShop,
    prefs,
  } = useApp()
  const [extraText, setExtraText] = useState('')
  const [saucePick, setSaucePick] = useState('')
  const [shareNote, setShareNote] = useState<string | null>(null)

  const { sauces } = shop
  const planningAhead = startsInFuture(weekPlan)
  const sauceRecipes = useMemo(
    () => recipes.filter(isSauceRecipe).sort((a, b) => a.title.localeCompare(b.title)),
    [recipes],
  )
  const unusedSauces = useMemo(
    () => sauceRecipes.filter((r) => !sauces.some((s) => s.recipeId === r.id)),
    [sauceRecipes, sauces],
  )

  const lines = useMemo(() => {
    const labels = {
      cook1: cookName('cook1'),
      cook2: cookName('cook2'),
    }
    return buildShopLines(
      weekPlan.slots,
      recipes,
      labels,
      shop.extras,
      sauces,
    )
  }, [weekPlan.slots, recipes, cookName, shop.extras, sauces])

  function submitExtra(e: FormEvent) {
    e.preventDefault()
    addExtra(extraText)
    setExtraText('')
  }

  function submitSauce(e: FormEvent) {
    e.preventDefault()
    if (!saucePick) return
    addSauceToShop(saucePick)
    setSaucePick('')
  }

  const grouped = useMemo(() => groupShopLines(lines, shop), [lines, shop])

  function amountOf(line: ShopLine): string {
    return formatAmountLine(formatShopAmount(line, prefs.unitSystem))
  }

  async function onShare() {
    const dinners = orderedSlots(weekPlan.slots, planStartDay(weekPlan)).flatMap((slot) => {
      const recipe = recipes.find((r) => r.id === slot.recipeId)
      return recipe ? [`${recipe.title} (${cookName(slot.cookId)})`] : []
    })
    const result = await shareText(shopMessage(grouped, dinners, amountOf))
    setShareNote(
      result === 'copied'
        ? 'List copied. Paste it into WhatsApp.'
        : result === 'failed'
          ? 'Could not share the list from this browser.'
          : null,
    )
  }

  function row(line: ShopLine) {
    const checked = isTicked(line, shop.checked)
    const amount = line.isExtra ? null : amountOf(line)
    const cupboard = !line.isExtra && isCupboardItem(line.name)
    const restock = Boolean(shop.restock[line.key])
    return (
      <li
        key={line.key}
        className={[
          'flex items-center rounded-xl border border-line bg-card',
          checked ? 'opacity-60' : '',
        ].join(' ')}
      >
        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 px-3 py-3 active:opacity-70">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0 accent-forest"
            checked={checked}
            onChange={(e) => setTicked(line, e.target.checked)}
            aria-label={`Got ${line.name}`}
          />
          <div className="min-w-0 flex-1">
            <p className={`font-semibold ${checked ? 'line-through' : ''}`}>
              {line.name}
              {amount ? (
                <span className="ml-2 font-normal text-ink-muted">{amount}</span>
              ) : null}
            </p>
            {line.fromMeals.length > 0 && (
              <p className="text-xs text-ink-muted">
                {line.fromMeals.join(' · ')}
              </p>
            )}
          </div>
        </label>
        {line.isExtra && (
          <button
            type="button"
            className="shrink-0 self-stretch px-3 text-xs font-semibold text-clay"
            onClick={() => line.extraId && removeExtra(line.extraId)}
          >
            Remove extra
          </button>
        )}
        {cupboard && !checked && (
          <button
            type="button"
            className="shrink-0 self-stretch px-3 text-xs font-semibold text-clay"
            onClick={() => setRestock(line.key, !restock)}
          >
            {restock ? 'Back to cupboard' : 'Need to buy'}
          </button>
        )}
      </li>
    )
  }

  return (
    <div className="space-y-4 pb-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-clay">
          {planningAhead ? 'Next week' : 'This week'}
        </p>
        <h1 className="font-display text-3xl text-ink">Shopping list</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Merged for the week · always matches your dinner plan · tick as you
          bag
        </p>
      </header>

      {lines.filter((l) => !l.isExtra).length === 0 && (
        <p className="rounded-xl bg-cream-dark/80 p-4 text-sm text-ink-muted">
          No planned meals or sauces yet. Add dinners on Plan, or pull a
          dressing into the shop below.
        </p>
      )}

      {lines.length > 0 && (
        <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b border-line bg-cream px-4 py-2">
          <p className="text-sm font-semibold text-ink" role="status">
            {grouped.toBuy > 0 ? `${grouped.toBuy} left to buy` : 'All bought'}
            {grouped.toCheck > 0 && (
              <span className="font-normal text-ink-muted">
                {' '}
                · {grouped.toCheck} to check at home
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onShare}
            className="shrink-0 rounded-xl bg-forest px-4 py-2 text-sm font-bold text-cream"
          >
            Share list
          </button>
        </div>
      )}
      {shareNote && <p className="text-sm text-ink-muted">{shareNote}</p>}

      {grouped.sections.map((section) => (
        <section key={section.id}>
          <h2 className="mb-1 font-display text-lg text-forest">
            {section.label}
          </h2>
          {section.id === 'cupboard' && (
            <p className="mb-2 text-xs text-ink-muted">
              Before you leave: tick what you have. Running low? Tap Need to buy.
            </p>
          )}
          <ul className="space-y-1">{section.lines.map(row)}</ul>
        </section>
      ))}

      {grouped.got.length > 0 && (
        <details className="rounded-2xl border border-line bg-cream-dark/50 p-3">
          <summary className="cursor-pointer font-display text-lg text-ink-muted">
            Got it ({grouped.got.length})
          </summary>
          <ul className="mt-2 space-y-1">{grouped.got.map(row)}</ul>
        </details>
      )}

      <section className="space-y-2 rounded-2xl border border-line bg-card p-4">
        <h2 className="font-display text-lg text-ink">Dressings & sauces</h2>
        <p className="text-xs text-ink-muted">
          Pull a book sauce into this week’s list when you want it with a meal.
          Ingredients merge with the shop; not on the meal plan.
        </p>
        {sauces.length > 0 && (
          <ul className="space-y-2">
            {sauces.map((add) => {
              const recipe = recipes.find((r) => r.id === add.recipeId)
              if (!recipe) return null
              return (
                <li
                  key={add.recipeId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-cream-dark/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/recipes/${recipe.id}`}
                      className="font-semibold text-forest"
                    >
                      {recipe.title}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {add.portions} portion
                      {add.portions === 1 ? '' : 's'} of ingredients
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-xs font-semibold text-clay"
                    onClick={() => removeSauceFromShop(add.recipeId)}
                  >
                    Remove
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {unusedSauces.length > 0 ? (
          <form onSubmit={submitSauce} className="flex gap-2">
            <select
              value={saucePick}
              onChange={(e) => setSaucePick(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-3 text-sm"
            >
              <option value="">Add a sauce…</option>
              {unusedSauces.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!saucePick}
              className="rounded-xl bg-forest px-4 py-3 font-bold text-cream disabled:opacity-40"
            >
              Add
            </button>
          </form>
        ) : (
          <p className="text-xs text-ink-muted">
            {sauceRecipes.length === 0
              ? 'No dressings in the book yet.'
              : 'All book sauces are already on this week’s shop.'}
          </p>
        )}
      </section>

      <form onSubmit={submitExtra} className="flex gap-2">
        <input
          value={extraText}
          onChange={(e) => setExtraText(e.target.value)}
          placeholder="Add extra (e.g. toilet paper)"
          className="flex-1 rounded-xl border border-line bg-card px-3 py-3"
        />
        <button
          type="submit"
          className="rounded-xl bg-forest px-4 py-3 font-bold text-cream"
        >
          Add
        </button>
      </form>

      <div>
        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                'Clear and resync the list? Ticks, extras and sauces are removed. Your dinners stay, and their ingredients are listed fresh.',
              )
            ) {
              clearShop()
            }
          }}
          className="w-full rounded-xl border border-line py-3 text-sm font-semibold text-ink-muted"
        >
          Clear / resync this week’s list
        </button>
      </div>
    </div>
  )
}
