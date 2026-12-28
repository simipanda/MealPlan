import { DEFAULT_HOUSEHOLD, DEFAULT_PREFS } from '../data/defaultHousehold'
import type {
  Cook,
  DayIndex,
  Household,
  MealTemplate,
  PlanHistoryEntry,
  Prefs,
  Protein,
  RecipeTagOverlay,
  ShopState,
  WeekPlan,
} from '../types'
import { MIN_PORTIONS } from './coverage'
import { createEmptyWeekPlan } from './week'

const KEYS = {
  household: 'mealplan.household',
  weekPlan: 'mealplan.weekPlan',
  history: 'mealplan.planHistory',
  tags: 'mealplan.tagOverrides',
  shop: 'mealplan.shop',
  prefs: 'mealplan.prefs',
  cooking: 'mealplan.cooking',
  oncePerWeekMigrated: 'mealplan.oncePerWeekMigrated',
} as const

/** Whether a browser storage change (null = everything) is this app's data. */
export function isAppKey(key: string | null): boolean {
  return key === null || (Object.values(KEYS) as string[]).includes(key)
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    const value: unknown = raw ? JSON.parse(raw) : null
    const sameShape =
      value !== null &&
      typeof value === 'object' &&
      Array.isArray(value) === Array.isArray(fallback)
    return sameShape ? (value as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    // Full or blocked storage: keep the app usable for this session
    console.error('Could not save', key, e)
  }
}

const LEGACY_ONCE_PER_WEEK: Protein[] = ['red', 'lamb', 'pork']

function sameProteins(a: Protein[], b: Protein[]): boolean {
  if (a.length !== b.length) return false
  const set = new Set(a)
  return b.every((p) => set.has(p))
}

/**
 * The old starter limited beef, lamb and pork only. Move that exact set to the
 * new default once; after that the household's own choice always stands.
 */
function migrateOncePerWeek(household: Household): void {
  if (localStorage.getItem(KEYS.oncePerWeekMigrated)) return
  if (sameProteins(household.oncePerWeekProteins, LEGACY_ONCE_PER_WEEK)) {
    household.oncePerWeekProteins = [...DEFAULT_HOUSEHOLD.oncePerWeekProteins]
  }
  writeJson(KEYS.oncePerWeekMigrated, true)
}

/** Migrate older household shapes (cook-level schedule → mealTemplates). */
function normalizeHousehold(raw: Partial<Household>): Household {
  const base = structuredClone(DEFAULT_HOUSEHOLD)
  if (!Array.isArray(raw.cooks)) return base

  const cooks: [Cook, Cook] = [
    {
      id: 'cook1',
      name: (raw.cooks[0] as Cook & { cookDay?: number })?.name ?? 'Sim',
    },
    {
      id: 'cook2',
      name: (raw.cooks[1] as Cook & { cookDay?: number })?.name ?? 'Adam',
    },
  ]

  let mealTemplates = raw.mealTemplates
  if (!Array.isArray(mealTemplates) || mealTemplates.length === 0) {
    // Legacy: schedule lived on cook objects
    const legacy = raw.cooks as Array<
      Cook & { cookDay?: DayIndex; coverDays?: DayIndex[]; portions?: number }
    >
    mealTemplates = legacy.map((c, i): MealTemplate => ({
      id: `meal-${c.id}`,
      cookId: c.id,
      coverDays:
        c.coverDays && c.coverDays.length > 0
          ? [...c.coverDays]
          : c.cookDay != null
            ? [c.cookDay]
            : [i === 0 ? 0 : 3],
      portions: c.portions ?? (i === 0 ? 6 : 4),
    }))
  }

  return {
    cooks,
    weekStartDay: raw.weekStartDay ?? base.weekStartDay,
    noRepeatWeeks: raw.noRepeatWeeks ?? base.noRepeatWeeks,
    peoplePerMeal: raw.peoplePerMeal ?? base.peoplePerMeal,
    oncePerWeekProteins: raw.oncePerWeekProteins ?? base.oncePerWeekProteins,
    mealTemplates: mealTemplates.map((t) => ({
      ...t,
      portions: Math.max(MIN_PORTIONS, t.portions || 0),
    })),
  }
}

export function loadHousehold(): Household {
  const household = normalizeHousehold(readJson<Partial<Household>>(KEYS.household, {}))
  migrateOncePerWeek(household)
  saveHousehold(household)
  return household
}

export function saveHousehold(household: Household): void {
  writeJson(KEYS.household, household)
}

function normalizeWeekPlan(raw: Partial<WeekPlan>, household: Household): WeekPlan {
  if (!raw.weekId || !Array.isArray(raw.slots) || raw.slots.length === 0) {
    return createEmptyWeekPlan(household)
  }
  const slots = raw.slots.map((s, i) => ({
    id: s.id || `meal-${i + 1}`,
    cookId: s.cookId,
    recipeId: s.recipeId,
    locked: Boolean(s.locked),
    portions: Math.max(MIN_PORTIONS, s.portions || 0),
    coverDays: [...(s.coverDays ?? [0])],
    ...(s.carbSideId !== undefined && { carbSideId: s.carbSideId }),
  }))
  return { weekId: raw.weekId, slots }
}

export function loadWeekPlan(household: Household): WeekPlan {
  return normalizeWeekPlan(readJson<Partial<WeekPlan>>(KEYS.weekPlan, {}), household)
}

export function saveWeekPlan(plan: WeekPlan): void {
  writeJson(KEYS.weekPlan, plan)
}

export function loadHistory(): PlanHistoryEntry[] {
  return readJson<PlanHistoryEntry[]>(KEYS.history, [])
}

export function saveHistory(history: PlanHistoryEntry[]): void {
  writeJson(KEYS.history, history)
}

export function loadTagOverrides(): Record<string, RecipeTagOverlay> {
  return readJson(KEYS.tags, {})
}

export function saveTagOverrides(overlays: Record<string, RecipeTagOverlay>): void {
  writeJson(KEYS.tags, overlays)
}

export const EMPTY_SHOP: ShopState = {
  checked: {},
  extras: [],
  sauces: [],
  restock: {},
}

export function loadShop(): ShopState {
  return { ...EMPTY_SHOP, ...readJson<Partial<ShopState>>(KEYS.shop, {}) }
}

export function saveShop(shop: ShopState): void {
  writeJson(KEYS.shop, shop)
}

export function loadPrefs(): Prefs {
  return { ...DEFAULT_PREFS, ...readJson<Partial<Prefs>>(KEYS.prefs, {}) }
}

export function savePrefs(prefs: Prefs): void {
  writeJson(KEYS.prefs, prefs)
}

/** Finished method steps, by meal, so the cook keeps their place. */
export function loadCooking(): Record<string, number[]> {
  return readJson<Record<string, number[]>>(KEYS.cooking, {})
}

export function saveCooking(cooking: Record<string, number[]>): void {
  writeJson(KEYS.cooking, cooking)
}

const BACKUP_APP = 'MealPlan'

/** Everything this phone knows, as one text file. */
export function makeBackup(now = new Date()): string {
  const data: Record<string, unknown> = {}
  for (const [name, key] of Object.entries(KEYS)) {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) data[name] = JSON.parse(raw)
    } catch {
      // Leave out a damaged entry; the rest is still worth keeping
    }
  }
  return JSON.stringify(
    { app: BACKUP_APP, savedAt: now.toISOString(), data },
    null,
    2,
  )
}

/** Replace what is on this phone. Changes nothing if the file is not a backup. */
export function restoreBackup(text: string): boolean {
  let data: Record<string, unknown>
  try {
    const file = JSON.parse(text) as { app?: unknown; data?: unknown } | null
    if (file?.app !== BACKUP_APP || !file.data || typeof file.data !== 'object') {
      return false
    }
    data = file.data as Record<string, unknown>
  } catch {
    return false
  }
  for (const [name, key] of Object.entries(KEYS)) {
    if (name in data) writeJson(key, data[name])
    else localStorage.removeItem(key)
  }
  return true
}
