export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type CookId = 'cook1' | 'cook2'

export type CookTag = CookId | 'either'

/** red = beef, white = poultry (chicken, turkey, …) */
export type Protein = 'red' | 'lamb' | 'white' | 'pork' | 'fish' | 'veg'

/** Per-portion heaviness; dinners usually derived from kcal bands. */
export type Indulgence = 'light' | 'medium' | 'rich'

/** Admin-set cuisine / food style for browse + filter. */
export type Cuisine =
  | 'mexican'
  | 'italian'
  | 'american'
  | 'british'
  | 'japanese'
  | 'thai'
  | 'korean'
  | 'indian'
  | 'chinese'
  | 'lithuanian'
  | 'caribbean'
  | 'african'
  | 'middleEastern'
  | 'greek'
  | 'spanish'
  | 'misc'

export type IngredientUnit =
  | 'g'
  | 'ml'
  | 'tsp'
  | 'tbsp'
  | 'each'
  | 'tin'
  | 'toTaste'
  | 'pinch'
  | 'clove'

export type UnitSystem = 'metric' | 'us'

export interface Ingredient {
  name: string
  qty: number | null
  unit: IngredientUnit
  /** Lets method steps show this amount, e.g. `{rice}`. */
  key?: string
  /** Cannot be split when cooking (eggs, bay leaves). */
  whole?: boolean
  /** Fresh fruit used only for its juice, so bottled juice works too. */
  juiceOnly?: boolean
}

export type CookTimeBand = 'easy' | 'medium' | 'hard'

/**
 * Where the recipe lives in the book.
 * `meal` — dinners on the week plan.
 * `sauce` — dressings, sauces, condiments (reuse only; not planned).
 */
export type RecipeCatalog = 'meal' | 'sauce'

/** Waiting time before cooking, on top of `totalMinutes`. */
export interface AheadTime {
  /** What happens, e.g. "marinate". */
  label: string
  /** Shortest wait that still works. */
  minutes: number
  /** Better if there is time, e.g. "overnight". */
  best: string
}

/** Per-portion macros with a swapped meat (written by recalc-macros.py). */
export type SwapMacros = Required<
  Pick<
    Recipe,
    | 'caloriesPerPortion'
    | 'proteinPerPortionG'
    | 'carbsPerPortionG'
    | 'fatPerPortionG'
    | 'indulgence'
  >
>

/** Recommended side carb when the original dish is meat/sauce-led. */
export interface CarbSideOption {
  id: string
  label: string
  /** Amounts for `basePortions` of the parent recipe. */
  ingredients: Ingredient[]
  /** Approx macros for **one portion** of this side alone (added to the dish). */
  caloriesPerPortion?: number
  proteinPerPortionG?: number
  carbsPerPortionG?: number
  fatPerPortionG?: number
}

export interface Recipe {
  id: string
  title: string
  basePortions: number
  /**
   * Approx kcal for **one portion** (one person’s plate), not the whole pot.
   * Head maths: portions × this number ≈ meal total.
   */
  caloriesPerPortion?: number
  /** Approx protein grams for one portion (dinners are at least 35). */
  proteinPerPortionG?: number
  /** Approx carbohydrate grams for one portion. */
  carbsPerPortionG?: number
  /** Approx fat grams for one portion. */
  fatPerPortionG?: number
  /** Prep + cook time in minutes (admin-set). */
  totalMinutes: number
  /** Marinating or chilling, not counted in `totalMinutes`. */
  ahead?: AheadTime
  /** Thumbnail path under public/. Always a saved copy, never a web address. */
  image?: string
  /** Who the photo belongs to, and where it came from. */
  imageCredit?: { text: string; url: string }
  /** Steps; amounts are references that scale (see `scaleMethodStep`). */
  method: string[]
  cookTag: CookTag
  protein: Protein
  /** Defaults to `meal` when omitted. */
  catalog?: RecipeCatalog
  /**
   * Optional alternate proteins for this dish (e.g. pork ↔ chicken).
   * Amounts stay the same; local overlay picks the active one.
   */
  proteinOptions?: Protein[]
  /** Short labels for swap chips (e.g. white → "Turkey mince"). */
  proteinOptionLabels?: Partial<Record<Protein, string>>
  /** Macros for each non-default swap. */
  proteinMacros?: Partial<Record<Protein, SwapMacros>>
  /**
   * When the source dish has no built-in carb, offer these side choices.
   * Cook picks one on the plan; ingredients join the shop.
   */
  carbSideOptions?: CarbSideOption[]
  cuisine: Cuisine
  indulgence: Indulgence
  kidFriendly: boolean
  ingredients: Ingredient[]
  /** Page the method and amounts come from. Opens in a new tab. */
  sourceUrl?: string
  /** Suggested recipe the household has not cooked and approved yet. */
  trial?: boolean
}

export interface RecipeTagOverlay {
  cookTag?: CookTag
  /** Active protein when the recipe allows swaps. */
  protein?: Protein
  indulgence?: Indulgence
  kidFriendly?: boolean
  /** The cook's own note, waiting to be worked into the recipe for good. */
  note?: string
  /** 1–5 household star rating; omit or 0 = unrated. Local only. */
  rating?: number
}

export interface Cook {
  id: CookId
  name: string
}

/** Default meal in the household weekly pattern (Settings). */
export interface MealTemplate {
  id: string
  cookId: CookId
  coverDays: DayIndex[]
  portions: number
}

export interface Household {
  cooks: [Cook, Cook]
  weekStartDay: DayIndex
  noRepeatWeeks: number
  peoplePerMeal: number
  /**
   * Proteins that may appear at most once each in a week’s plan
   * (e.g. beef once, pork once, fish once). Unticked = can repeat.
   */
  oncePerWeekProteins: Protein[]
  /** How many / which meals a new week starts with. */
  mealTemplates: MealTemplate[]
}

export interface MealSlot {
  id: string
  cookId: CookId
  recipeId: string | null
  locked: boolean
  portions: number
  coverDays: DayIndex[]
  /** Selected `carbSideOptions[].id` for this week’s meal, if the recipe offers sides. */
  carbSideId?: string | null
}

export interface WeekPlan {
  weekId: string
  slots: MealSlot[]
}

export interface PlanHistoryEntry {
  weekId: string
  recipeIds: string[]
}

export interface ShopExtra {
  id: string
  label: string
}

/** Dressing/sauce from the book, pulled into this week’s shop only. */
export interface ShopSauceAdd {
  recipeId: string
  /** Scales the sauce recipe’s basePortions (default = one full recipe batch). */
  portions: number
}

export interface ShopState {
  /** Amount ticked off per line. `true` in ticks saved by older versions. */
  checked: Record<string, number | boolean>
  extras: ShopExtra[]
  /** Sauces/dressings whose ingredients join the shop list this week. */
  sauces: ShopSauceAdd[]
  /** Cupboard lines that ran low, so they move to the shop sections. */
  restock: Record<string, boolean>
}

export interface Prefs {
  unitSystem: UnitSystem
}

export interface EffectiveRecipe extends Recipe {
  /** Published default protein before local swap overlay. */
  baseProtein: Protein
  /** The household set light / medium / rich by hand. */
  indulgenceEdited?: boolean
  /** Local star rating 1–5, or null if unrated. */
  rating: number | null
  /** The cook's own note, or empty. */
  note?: string
}
