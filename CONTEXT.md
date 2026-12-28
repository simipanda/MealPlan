# MealPlan

A mobile-first PWA for a two-cook household recipe book and weekly dinner plan.

## Glossary

- **Household** — two cooks, week-start day, no-repeat window, and schedule defaults.
- **Cook** — a named person. Default evenings and portions belong to the weekly pattern of meals in Settings.
- **Recipe** — a published dish in `recipes.json`, optionally with local tag overlays. Includes cuisine, total cook minutes (prep+cook), ingredients, method, **per-portion macros** (kcal + protein/carbs/fat grams; one plate, not the whole pot), an optional source link, optional protein swaps, optional **carb side choices** (`carbSideOptions`) when the original dish has no baked-in carb, and an optional admin thumbnail under `public/images/recipes/`. How this house cooks the dish is written into ingredients and method (a recipe note is only a reminder until then). Dinners give **at least 35g protein per portion**, counted on edible meat (not bone). Macros are calculated from ingredients.
- **Trial recipe** — a suggested dish (with or without an original link) that the household has not cooked and approved yet. Shows a "Trial" label until they report back; it can still be planned.
- **Carb side** — recommended sides (rice, couscous, garlic bread, …) on meat/sauce-led dinners. The cook picks one on the plan (`MealSlot.carbSideId`); that side’s ingredients join the shop, and its per-portion macros are added to the dish macros for the plate kcal.
- **Protein swap** — optional alternate meats on a recipe (e.g. pork ↔ chicken). Amounts stay the same; the active choice is stored locally and drives once-per-week protein rules and shop meat names.
- **Star rating** — local 1–5 rating per recipe (this device only).
- **Cuisine** — one style tag per recipe (Mexican, Italian, British, …, Misc) for browse/filter/search.
- **Cook time band** — Easy ≤30 min, Medium 31–60, Hard 61+ (derived from `totalMinutes`).
- **Week plan** — one week’s Meal 1 / Meal 2 assignments plus this-week overrides.
- **Meal slot** — one cook’s recipe for the week (lockable; portions and cover days overridable).
- **Coverage days** — evenings that meal feeds (cook night plus reheats).
- **People per meal** — typical diners per evening; used to map portions ↔ coverage evenings (evenings ≈ portions ÷ people).
- **Shop list** — merged scaled ingredients for the week’s meals, plus optional book sauces/dressings pulled in for the week, plus ephemeral extras.
- **Shop section** — where an item sits in Asda (fruit, veg, herbs, raw meat and fish, deli, then the rest, in the household's walking order), set in `src/data/aisles.ts`. The list follows that order.
- **Cupboard item** — usually at home already: oils, salt, pepper, dried spices, flour, cornflour, soy sauce, stock. Listed first to check before leaving; "Need to buy" moves it into its shop section.
- **Recipe note** — the cook's own note on a recipe, on this phone only, until it is sent back and worked into the recipe for good.
- **Backup** — one text file holding everything saved on the phone.
- **Dressings & sauces** — `catalog: "sauce"` recipes. Not on the meal plan; can still push ingredients into the current shop.

Coverage evenings cannot overlap between meals. Changing portions updates that meal’s cook/reheat nights on the week strip; changing coverage updates portions (evenings × people). Ingredients scale to the meal’s portion count.


## Decisions

- Marinating is optional beyond 30 minutes. The wait is shown next to the cook time, not inside it.
- Lemon and lime follow the original recipe (fresh or juice) and show the other option beside it (1 lemon = 3 tbsp, 1 lime = 2 tbsp). Zest, wedges and halves are always fresh.
- Simple lasagne is all 5% lean beef, never beef and pork mixed.
- New recipes should be quick, one pot or close to it, healthy and bold: lemony or sour, nuts, dried fruit (apricots, prunes), Middle Eastern flavours.
- Less salt: no-added-salt stock, unsalted butter, at most ⅛ tsp added salt per portion. Soy, fish sauce and other flavour ingredients stay as the recipe has them.
- A dish counts as its main meat for once-per-week rules; a second meat is only flagged ("+ Pork").
- The week changes over by itself once its seven days are over: the old plan joins the history, and last week's ticks and sauces leave the shop. Extras stay until deleted. "Finish this week" on Plan does it early, and that plan then lasts through the week it was made for.
- Settings are the defaults for new weeks. Changing the week-start day moves the default evenings, never the current plan; the next week then starts on the new day nearest to the end of this one, and can be planned as soon as this one is over. Changes on Plan are for that week only and never change Settings.
- The shop list always follows the plan. "Clear / resync this week’s list" removes ticks, extras and sauces, never the plan; the planned dinners' ingredients stay listed.
- Ticked shop items move to "Got it" at the bottom, so whatever is still listed is still to buy.
- Cook mode keeps the screen on and remembers finished steps for the week.
- The two phones do not sync. Sharing sends a copy of the list.
- A shop tick remembers the amount bagged, so it comes off if the plan later needs more.
- A meal's evenings never run past the end of the week.
- Minimum is 2 portions. Method amounts are linked to ingredients, so ingredients, method, side carb and shop always agree.
- When meat is raised to reach 35g protein, sauce and seasoning rise with it so the dish tastes like the original.
- Published recipes live in `public/recipes.json` and ship with GitHub Pages deploys.
- Living state (plan, history, tags, shop, prefs, household) lives in `localStorage`.
- In-app recipe editing is tags (cook, indulgence, kid-friendly), local star rating, and protein swap when `proteinOptions` is set on the recipe. Cuisine, minutes, ingredients, method, calories, source links, images, and which swaps exist are set in `recipes.json` / static assets. See `docs/agents/recipes.md`. Missing images show a protein-coloured placeholder. Original recipe link is optional reference.
- Recipe detail and cook/shop views scale ingredients to this week’s meal-slot portions when the recipe is on the plan.

- Randomise never silently reuses a recipe blocked by history or health rules.
- Once-per-week is per protein type. Default ticks everything except poultry (chicken and turkey share that category and may repeat). Beef + pork in the same week is allowed; the Plan shows a soft red-meat warning when both appear.
- At most one **rich** meal per week.
- **Cuisine variety:** each cuisine at most once per week (no Italian+Italian). Flavour families also at most once: East/SE Asian (JP/KR/CN/TH), Mediterranean (Italian/Greek/Spanish), Latin (Mexican/Caribbean).
- **Indulgence** is light / medium / rich from per-portion kcal (~under 500 / 500–650 / over 650), shown with soft green / amber / clay chips.
- Household taste: dinners are carnivore — real meat on every meal; tofu never as the main protein. Every dinner includes a proper carb (rice, pasta, potatoes, bread, wraps, couscous, quinoa, etc.) — meat + veg alone is not enough. Built-in carb goes in `ingredients`; otherwise use `carbSideOptions` + plan picker (not vague “or bread to serve” lines). ~35g protein per portion minimum. No cast-iron skillet recipes (pan / pot / slow cooker / oven tray or ceramic dish only). Thai basil is scarce in the UK — use named substitutes. Details in `docs/agents/recipes.md`.
