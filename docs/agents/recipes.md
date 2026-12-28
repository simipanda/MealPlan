# Filling out recipes

How to add or edit a dish in MealPlan so shop, cook mode, calories, and protein swaps work.

Published data lives in `public/recipes.json`. Photos go under `public/images/recipes/`. Optional study markdown under `recipes/` is for critique only — the app reads JSON.

## Steps

1. **Add or edit the object** in `public/recipes.json` (keep `id` stable — it is the key in plans and localStorage overlays).
2. **Fill required fields** (see Reference below).
3. **Write ingredients** with real amounts in app units so shop can scale.
4. **Write method** as short cook/prep steps, with every amount as a reference (see Method).
5. **Hit the protein floor** for dinners — about **35g protein per portion** (benchmark ~**125g raw chicken breast** or equivalent meat per person). Raise the meat grams in ingredients if short.
6. **Calculate macros** — run `python scripts/recalc-macros.py`. Never type them by hand. A new ingredient name needs a row in `scripts/nutrition.json` first, and a place in `src/data/aisles.ts` so the shop list can sort it (a test checks).
7. **Set `proteinOptions` only when a meat swap is normal** for this house (same grams, different animal).
8. **Always add a photo that shows this dish as written** (a test checks one is set). Use the source recipe's own photo (the page's `og:image`), saved at about 1000px as `public/images/recipes/{id}.jpg`, and record `imageCredit: { text, url }` (older recipes rely on the Original recipe link for credit). The app must work with no internet, so never point `image` or anything else the app loads at a live website. Look at it before publishing. If the source has none, use an openly licensed photo (CC BY, BY-SA, CC0) whose visible ingredients match, saved as `public/images/recipes/{id}.jpg`. Then run `python scripts/shrink-photos.py`: it makes the phone-sized `.webp` and list thumbnail, updates `image`, and removes the original.
9. **Check in the app** — recipe detail shows amounts, method, macros; shop scales when the dish is on the plan; meat chips appear if swaps exist.

**Done when:** the tests pass (`recipeBook.test.ts` checks the published book) and the recipe has ingredients with quantities, a usable method, meat + carb for dinners, ~35g protein/portion, full macros, the right default protein, swaps only if intentional, and a working image path.

## Reference

### Required fields

| Field | Meaning |
|---|---|
| `id` | Stable slug (`chicken-tagine`) |
| `title` | Display name |
| `basePortions` | How many people the listed amounts feed |
| `totalMinutes` | Prep + cook, without any marinating or chilling (see `ahead`) |
| `cookTag` | `cook1` \| `cook2` \| `either` |
| `protein` | Default: `white` \| `red` \| `pork` \| `lamb` \| `fish` \| `veg` |
| `cuisine` | One cuisine key from the app list |
| `indulgence` | `light` \| `medium` \| `rich` (from kcal/portion: ≤499 / 500–650 / ≥651) |
| `kidFriendly` | boolean |
| `ingredients` | Array of `{ key, name, qty, unit, whole? }` for `basePortions`. `key` is what method steps refer to; `whole` marks things you cannot split (eggs, bay leaves) |
| `method` | Array of step strings |
| `caloriesPerPortion` | Approx kcal for **one portion** (meals) |
| `proteinPerPortionG` | Approx protein grams for **one portion** (meals; ≥ ~35) |
| `carbsPerPortionG` | Approx carb grams for **one portion** (meals) |
| `fatPerPortionG` | Approx fat grams for **one portion** (meals) |

### Optional fields

| Field | Meaning |
|---|---|
| `sourceUrl` | Original page (opens as “Original recipe”) |
| `trial` | `true` shows a "Trial" label. Set it on any new suggested recipe, linked or not. When the household has cooked it and approves, apply their changes and delete the field |
| `image` | Path under `public/`, e.g. `images/recipes/foo.webp` (made by `scripts/shrink-photos.py`) |
| `proteinOptions` | Extra proteins allowed as swaps, e.g. `["pork","white"]` |
| `proteinOptionLabels` | Chip labels, e.g. `{ "white": "Turkey mince" }` |
| `ahead` | Marinating or chilling before cooking: `{ label, minutes, best }`. `minutes` is the shortest wait that works (30 for marinades); `best` is the optional longer one |
| `proteinMacros` | Written by `recalc-macros.py` for each meat swap. Never typed by hand |
| `carbSideOptions` | Side-carb choices when the original dish has no baked-in carb: `[{ id, label, ingredients, caloriesPerPortion, proteinPerPortionG, carbsPerPortionG, fatPerPortionG }]` (side macros are for the side alone; dish macros exclude them) |
| `catalog` | `meal` (default) or `sauce` for dressings/sauces |

Macros are required for **meals**. For sauces they are optional (one sauce serving, not a dinner).

Do **not** use `householdNotes`. Real changes belong in `ingredients` / `method`. The household sends its own cooking notes from Settings ("Send recipe notes", with recipe ids): work them into the recipe, then tell them to delete the note.

### Meals vs dressings & sauces

- **`catalog: "meal"`** — dinners; randomise and week plan use these only.
- **`catalog: "sauce"`** — dressings, sauces, condiments. Shown under **Dressings & sauces** in the book. Never planned as a meal. Cooks can **add their ingredients to this week’s shop** ad hoc (Shop tab or recipe detail).

### Ingredient units

Only these units scale in shop/cook:

`g` · `ml` · `tsp` · `tbsp` · `each` · `tin` · `clove` · `pinch` · `toTaste`

Rules:

- Prefer **metric weights/volumes** (`g`, `ml`) for shoppable items.
- `qty` may be `null` only for salt, black pepper and oil spray (`toTaste`).
- One line per ingredient, UK names, no amounts or prep in the name ("Onion", not "½ onion, chopped"). Prep goes in the method. Reuse names from `scripts/nutrition.json` so the shop merges them.
- A `tin` is the UK standard 400g / 400ml. The recipe shows weight for part tins; the shop rounds up.
- Convert US cups by the real weight of that ingredient (60g for 2 cups of spinach, 190g for a cup of rice), never a flat rate.
- Bone-in cuts: list the bought weight and say "bone-in" in the name. Protein counts the edible part only.
- **Carbs / sides that are part of the meal** (couscous, rice) get a normal human dry weight: about **70 g dry couscous or rice per person** × `basePortions`.
- **Lemon and lime:** follow the original. Fresh fruit that is only squeezed gets `juiceOnly: true`, and the method says "the juice of {lemon} lemon[s] (or {lemon:juice} bottled)". Fruit for zest, wedges or roasting has no flag. "Lemon juice" / "Lime juice" in spoons shows the fresh equivalent by itself.
- **White lasagne sauce (jar)** is listed in grams. The app says how many jars to buy (440g normal, 655g large).
- **Salt:** stock is always "(no added salt)" and butter is "Unsalted butter". Added salt is at most ⅛ tsp per portion. Never cut soy sauce, fish sauce, miso or other flavour ingredients to lower salt.
- If this house always uses two tins of tomatoes, write `2` + `tin` — do not leave a note about it.
- `protein` is the main meat (chicken cacciatore is `white`). The app flags a second meat, such as prosciutto, from the ingredient names.
- Protein swaps keep the **same grams**; only the meat name / protein category changes at cook time.

### Method

- Short numbered actions: brown, simmer, serve.
- Never type a batch amount. Refer to it so it scales: `{rice}` all of it, `{oil*1/2}` part of it, `{300ml}` for water and other things not shopped for. Write `{onion} chopped onion[s]` so the plural follows the amount.
- Write the dish **as this house cooks it** (chicken not monkfish, two tins already in the sauce, couscous in the ingredients).
- Do not leave “follow the original” as the only step once amounts exist.

### Calories and macros

All of `caloriesPerPortion`, `proteinPerPortionG`, `carbsPerPortionG`, and `fatPerPortionG` are **per portion**, so you can do the maths in your head:

`people eating × value ≈ meal total`

Never store the whole-pot total. If a source lists nutrition for the whole recipe, **divide by `basePortions`** before saving.

- Compare the calculated numbers with the source’s per-serving ones; a big gap usually means a wrong amount.
- Keep kcal roughly consistent with `4×protein + 4×carbs + 9×fat`.
- Dressings: one serving of dressing, not a dinner; 35g protein floor does **not** apply.
- App: detail shows the macros panel; lists may show `~N kcal/portion`.

### Protein floor (dinners)

Each dinner portion should deliver **~35g protein minimum**.

- Benchmark: about **125g raw chicken breast per person** (or equivalent other meat by protein density).
- **Keep the flavour of the original.** If meat goes up to reach the floor, raise sauce, stock, aromatics and seasoning by the same factor. Plain pasta or rice stays at a normal serving; in one-pot rice dishes keep the liquid matched to the rice.
- Scale the meat ingredient: e.g. `basePortions` 4 → about **500g** chicken/mince minimum before sauce losses.
- Protein swaps keep the **same grams**; bump the shared meat line so every swap still clears the floor.
- Do not ship “token” meat amounts that leave a hungry plate.

### Household cooking rules

- **Every dinner meal must have real meat** (chicken, turkey, beef, pork, lamb, or fish/prawns). No vegetarian mains.
- **Every dinner meal must include a proper carb** so the plate fills you up: rice, pasta, noodles, potatoes, bread, wraps/tortillas, couscous, quinoa, or similar. Meat + veg alone is not a complete meal.
  - If the **source recipe already includes** the carb (pasta bake, noodle dish, burrito bowls with rice written in), put it in `ingredients` with real amounts.
  - If the source is **meat/sauce-led** (no baked-in carb), do **not** invent a vague “pasta or bread to serve” line. Set `carbSideOptions` instead — a short list of recommended sides (`id`, `label`, `ingredients` for `basePortions`, plus per-portion macros for the side alone). Recipe macros are **without** the side; the app adds the chosen side’s macros to the plate kcal. The plan dropdown picks one; that side joins the shop.
- **~35g protein per portion** (see Protein floor above).
- **Tofu is never the main protein.** Optional as a small extra only if a meat dish already has proper meat.
- **Kit:** frying pan / wok, saucepan / pot, slow cooker, oven (metal tray or ceramic/clay lasagne-style dish). **Do not** write recipes that need a cast-iron / iron skillet as the hero cookware.
- **Thai basil** is hard to buy in the UK. Prefer Italian basil + a squeeze of lime, or mint + basil; note the substitute in the method. Do not rely on Thai basil alone.

### Protein swaps

Use when the same recipe is routinely cooked with another meat (ramen pork↔chicken, cowboy pasta pork↔turkey mince).

1. Set `protein` to the default.
2. Set `proteinOptions` to include that default plus alternatives.
3. Set `proteinOptionLabels` for clear chips (`Chicken`, `Turkey mince`).
4. Leave ingredient grams as for the default meat; the app renames mince/ground meat lines when the cook picks a swap.

Bacon and other fixed items stay as written.

### Local-only (not in JSON)

Star ratings and the active protein swap choice are saved in the browser (`localStorage` tag overlays). Re-publishing JSON does not wipe ratings unless the user clears site data.

The files in `recipes/*.md` are study notes only. Edit `public/recipes.json` directly.
