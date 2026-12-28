import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_HOUSEHOLD, DEFAULT_PREFS } from '../data/defaultHousehold'
import {
  cookNightFromCover,
  firstFreeDay,
  MIN_PORTIONS,
  syncSlotFromPortions,
} from '../lib/coverage'
import { isSauceRecipe, mergeAllRecipes, loadRecipes } from '../lib/recipes'
import { shopForNewWeek, type ShopLine } from '../lib/shop'
import { defaultCarbSideId } from '../lib/carbSides'
import { manualPickStatus, randomiseUnlockedSlots } from '../lib/randomise'
import {
  EMPTY_SHOP,
  isAppKey,
  loadHistory,
  loadHousehold,
  loadPrefs,
  loadShop,
  loadTagOverrides,
  loadWeekPlan,
  restoreBackup,
  saveHistory,
  saveHousehold,
  savePrefs,
  saveShop,
  saveTagOverrides,
  saveWeekPlan,
} from '../lib/storage'
import {
  addToHistory,
  createEmptyWeekPlan,
  isPastWeek,
  moveDays,
  newMealSlotId,
  planAfter,
  planStartDay,
  recentRecipeIds,
} from '../lib/week'
import type {
  CookId,
  DayIndex,
  EffectiveRecipe,
  Household,
  MealSlot,
  PlanHistoryEntry,
  Prefs,
  Recipe,
  RecipeTagOverlay,
  ShopExtra,
  ShopState,
  UnitSystem,
  WeekPlan,
} from '../types'

interface AppContextValue {
  ready: boolean
  error: string | null
  recipes: EffectiveRecipe[]
  household: Household
  setHousehold: (h: Household) => void
  weekPlan: WeekPlan
  prefs: Prefs
  setUnitSystem: (u: UnitSystem) => void
  shop: ShopState
  setTicked: (line: ShopLine, ticked: boolean) => void
  /** Cupboard item ran low: list it with the shopping, or put it back. */
  setRestock: (key: string, restock: boolean) => void
  /** False when the file is not a MealPlan backup. */
  restore: (backup: string) => boolean
  addExtra: (label: string) => void
  removeExtra: (id: string) => void
  addSauceToShop: (recipeId: string, portions?: number) => void
  removeSauceFromShop: (recipeId: string) => void
  /** Empties what was added or ticked. The plan, and so its ingredients, stay. */
  clearShop: () => void
  updateTags: (recipeId: string, overlay: RecipeTagOverlay) => void
  blockedRecipeIds: Set<string>
  randomise: () => {
    errors: { slotId: string; cookId: CookId; reason: string }[]
  }
  setSlot: (slotId: string, patch: Partial<MealSlot>) => void
  /** Portions also drive how many evenings the week strip covers. */
  setSlotPortions: (slotId: string, portions: number) => void
  assignRecipe: (
    slotId: string,
    recipeId: string,
    options?: { overrideCookTag?: boolean },
  ) => void
  addMealThisWeek: () => void
  removeMealThisWeek: (slotId: string) => void
  startNextWeek: () => void
  getRecipe: (id: string | null) => EffectiveRecipe | undefined
  cookName: (id: CookId) => string
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rawRecipes, setRawRecipes] = useState<Recipe[]>([])
  const [household, setHouseholdState] = useState<Household>(DEFAULT_HOUSEHOLD)
  const [weekPlan, setWeekPlanState] = useState<WeekPlan>(() =>
    createEmptyWeekPlan(DEFAULT_HOUSEHOLD),
  )
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS)
  const [shop, setShopState] = useState<ShopState>(EMPTY_SHOP)
  const [tagOverrides, setTagOverridesState] = useState<
    Record<string, RecipeTagOverlay>
  >({})
  const [history, setHistoryState] = useState<PlanHistoryEntry[]>([])

  /** Show what is saved on this phone. */
  const loadSaved = useCallback((book: Recipe[]) => {
    const hh = loadHousehold()
    const known = new Set(book.map((r) => r.id))
    const plan = loadWeekPlan(hh)
    setHouseholdState(hh)
    setWeekPlanState({
      ...plan,
      // A recipe removed from the book leaves its meal free to pick again
      slots: plan.slots.map((s) =>
        s.recipeId && !known.has(s.recipeId)
          ? { ...s, recipeId: null, locked: false }
          : s,
      ),
    })
    setPrefsState(loadPrefs())
    setShopState(loadShop())
    setTagOverridesState(loadTagOverrides())
    setHistoryState(loadHistory())
  }, [])

  useEffect(() => {
    let cancelled = false
    async function boot() {
      try {
        const loaded = await loadRecipes(import.meta.env.BASE_URL)
        if (cancelled) return

        setRawRecipes(loaded)
        loadSaved(loaded)
        // Ask the phone not to clear the plan and ratings to free up space
        void navigator.storage?.persist?.()
        setReady(true)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to start app')
          setReady(true)
        }
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [loadSaved])

  // A second open copy (browser tab and home screen app) must not save old data
  useEffect(() => {
    if (!ready || error) return
    const onStorage = (e: StorageEvent) => {
      if (isAppKey(e.key)) loadSaved(rawRecipes)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [ready, error, rawRecipes, loadSaved])

  const recipes = useMemo(
    () => mergeAllRecipes(rawRecipes, tagOverrides),
    [rawRecipes, tagOverrides],
  )

  const setWeekPlan = useCallback((p: WeekPlan) => {
    setWeekPlanState(p)
    saveWeekPlan(p)
  }, [])

  /** Settings are the defaults for new weeks; this week's plan keeps its own days. */
  const setHousehold = useCallback(
    (h: Household) => {
      if (h.weekStartDay !== household.weekStartDay) {
        const [from, to] = [household.weekStartDay, h.weekStartDay]
        h = {
          ...h,
          mealTemplates: h.mealTemplates.map((t) => ({
            ...t,
            coverDays: moveDays(t.coverDays, from, to),
          })),
        }
      }
      setHouseholdState(h)
      saveHousehold(h)
    },
    [household.weekStartDay],
  )

  const setUnitSystem = useCallback((unitSystem: UnitSystem) => {
    setPrefsState((prev) => {
      const next = { ...prev, unitSystem }
      savePrefs(next)
      return next
    })
  }, [])

  const setTicked = useCallback((line: ShopLine, ticked: boolean) => {
    setShopState((prev) => {
      const next = {
        ...prev,
        checked: { ...prev.checked, [line.key]: ticked && (line.qty ?? 0) },
      }
      saveShop(next)
      return next
    })
  }, [])

  const setRestock = useCallback((key: string, restock: boolean) => {
    setShopState((prev) => {
      const next = { ...prev, restock: { ...prev.restock, [key]: restock } }
      saveShop(next)
      return next
    })
  }, [])

  const restore = useCallback(
    (backup: string) => {
      if (!restoreBackup(backup)) return false
      loadSaved(rawRecipes)
      return true
    },
    [loadSaved, rawRecipes],
  )

  const addExtra = useCallback((label: string) => {
    const trimmed = label.trim()
    if (!trimmed) return
    const extra: ShopExtra = { id: crypto.randomUUID(), label: trimmed }
    setShopState((prev) => {
      const next = { ...prev, extras: [...prev.extras, extra] }
      saveShop(next)
      return next
    })
  }, [])

  const removeExtra = useCallback((id: string) => {
    setShopState((prev) => {
      const next = {
        ...prev,
        extras: prev.extras.filter((e) => e.id !== id),
      }
      saveShop(next)
      return next
    })
  }, [])

  const addSauceToShop = useCallback(
    (recipeId: string, portions?: number) => {
      const recipe = recipes.find((r) => r.id === recipeId)
      if (!recipe || !isSauceRecipe(recipe)) return
      const qty = portions ?? recipe.basePortions
      setShopState((prev) => {
        const without = prev.sauces.filter((s) => s.recipeId !== recipeId)
        const next = {
          ...prev,
          sauces: [...without, { recipeId, portions: qty }],
        }
        saveShop(next)
        return next
      })
    },
    [recipes],
  )

  const removeSauceFromShop = useCallback((recipeId: string) => {
    setShopState((prev) => {
      const next = {
        ...prev,
        sauces: prev.sauces.filter((s) => s.recipeId !== recipeId),
      }
      saveShop(next)
      return next
    })
  }, [])

  const clearShop = useCallback(() => {
    setShopState(EMPTY_SHOP)
    saveShop(EMPTY_SHOP)
  }, [])

  const updateTags = useCallback((recipeId: string, overlay: RecipeTagOverlay) => {
    setTagOverridesState((prev) => {
      const next = { ...prev, [recipeId]: { ...prev[recipeId], ...overlay } }
      saveTagOverrides(next)
      return next
    })
  }, [])

  const setSlot = useCallback((slotId: string, patch: Partial<MealSlot>) => {
    setWeekPlanState((prev) => {
      const slots = prev.slots.map((s) =>
        s.id === slotId
          ? {
              ...s,
              ...patch,
              id: s.id,
              coverDays: patch.coverDays
                ? ([...patch.coverDays] as DayIndex[])
                : s.coverDays,
            }
          : s,
      )
      const next = { ...prev, slots }
      saveWeekPlan(next)
      return next
    })
  }, [])

  const setSlotPortions = useCallback(
    (slotId: string, portions: number) => {
      const slot = weekPlan.slots.find((s) => s.id === slotId)
      if (!slot) return
      const startDay = planStartDay(weekPlan)
      const takenByOthers = new Set(
        weekPlan.slots.filter((s) => s.id !== slotId).flatMap((s) => s.coverDays),
      )
      setSlot(
        slotId,
        syncSlotFromPortions(
          cookNightFromCover(slot.coverDays, startDay),
          portions,
          household.peoplePerMeal,
          startDay,
          takenByOthers,
        ),
      )
    },
    [setSlot, weekPlan, household.peoplePerMeal],
  )

  /** Cooked too recently to plan again. */
  const blockedRecipeIds = useMemo(
    () => recentRecipeIds(history, weekPlan.weekId, household.noRepeatWeeks),
    [history, weekPlan.weekId, household.noRepeatWeeks],
  )

  const assignRecipe = useCallback(
    (
      slotId: string,
      recipeId: string,
      options: { overrideCookTag?: boolean } = {},
    ) => {
      const slotIndex = weekPlan.slots.findIndex((s) => s.id === slotId)
      const recipe = recipes.find((r) => r.id === recipeId)
      if (slotIndex < 0 || !recipe) return
      const status = manualPickStatus(
        recipe,
        {
          recipes,
          slots: weekPlan.slots,
          slotIndex,
          blockedRecipeIds,
          oncePerWeekProteins: household.oncePerWeekProteins,
        },
        { overrideCookTag: options.overrideCookTag },
      )
      if (!status.ok) return
      setSlot(slotId, {
        recipeId,
        locked: true,
        // Picking the same dish again keeps its side
        ...(weekPlan.slots[slotIndex]!.recipeId !== recipeId && {
          carbSideId: defaultCarbSideId(recipe),
        }),
      })
    },
    [
      setSlot,
      weekPlan.slots,
      recipes,
      blockedRecipeIds,
      household.oncePerWeekProteins,
    ],
  )

  const addMealThisWeek = useCallback(
    () => {
      const id = newMealSlotId()
      setWeekPlanState((prev) => {
        const day = firstFreeDay(
          prev.slots.flatMap((s) => s.coverDays),
          planStartDay(prev),
        )
        if (day === null) return prev
        const slot: MealSlot = {
          id,
          cookId: 'cook1',
          recipeId: null,
          locked: false,
          portions: Math.max(MIN_PORTIONS, household.peoplePerMeal),
          coverDays: [day],
        }
        const next = { ...prev, slots: [...prev.slots, slot] }
        saveWeekPlan(next)
        return next
      })
    },
    [household.peoplePerMeal],
  )

  const removeMealThisWeek = useCallback((slotId: string) => {
    setWeekPlanState((prev) => {
      if (prev.slots.length <= 1) return prev
      const next = {
        ...prev,
        slots: prev.slots.filter((s) => s.id !== slotId),
      }
      saveWeekPlan(next)
      return next
    })
  }, [])

  /** File the finished plan, then start the next one. Only extras stay on the shop. */
  const startNextWeek = useCallback(() => {
    const nextHistory = addToHistory(history, weekPlan)
    setHistoryState(nextHistory)
    saveHistory(nextHistory)
    setShopState((prev) => {
      const next = shopForNewWeek(prev)
      saveShop(next)
      return next
    })
    setWeekPlan(planAfter(weekPlan, household))
  }, [weekPlan, history, household, setWeekPlan])

  // Phones keep the app open for days, so check the week whenever it is reopened
  useEffect(() => {
    if (!ready || error) return
    const check = () => {
      if (
        document.visibilityState === 'visible' &&
        isPastWeek(weekPlan)
      ) {
        // Another open copy may already have started this week
        const saved = loadWeekPlan(household)
        if (isPastWeek(saved)) startNextWeek()
        else loadSaved(rawRecipes)
      }
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [ready, error, weekPlan, household, startNextWeek, rawRecipes, loadSaved])

  const randomise = useCallback(() => {
    const { slots, errors } = randomiseUnlockedSlots(
      recipes,
      weekPlan.slots,
      blockedRecipeIds,
      household.oncePerWeekProteins,
    )
    const next: WeekPlan = {
      ...weekPlan,
      slots,
    }
    setWeekPlan(next)
    return { errors }
  }, [
    weekPlan,
    blockedRecipeIds,
    household.oncePerWeekProteins,
    recipes,
    setWeekPlan,
  ])

  const getRecipe = useCallback(
    (id: string | null) => (id ? recipes.find((r) => r.id === id) : undefined),
    [recipes],
  )

  const cookName = useCallback(
    (id: CookId) => household.cooks.find((c) => c.id === id)?.name ?? id,
    [household],
  )

  const value: AppContextValue = {
    ready,
    error,
    recipes,
    household,
    setHousehold,
    weekPlan,
    prefs,
    setUnitSystem,
    shop,
    setTicked,
    setRestock,
    restore,
    addExtra,
    removeExtra,
    addSauceToShop,
    removeSauceFromShop,
    clearShop,
    updateTags,
    blockedRecipeIds,
    randomise,
    setSlot,
    setSlotPortions,
    assignRecipe,
    addMealThisWeek,
    removeMealThisWeek,
    startNextWeek,
    getRecipe,
    cookName,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
