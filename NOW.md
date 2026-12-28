# NOW

## Goal

MealPlan PWA for Sim and Adam. Features for this version are done.

## Done

- Plan, randomise, locks, portions, shop, cook mode, filters, settings
- Live: https://simipanda.github.io/MealPlan/
- Macros; ~35g protein floor; meat + carb on every dinner
- Indulgence light/medium/rich; cuisine variety on randomise
- Plan thumbnails; shop merges garlic toTaste into cloves
- Side-carb picker for meat/sauce-led dinners → shop list + plate macros

## Next

User feedback only. 35 recipes are on trial (`trial: true`): when the user reports back after cooking one, apply their changes and remove the flag.

## Latest

- Shop grouped by Asda section with a cupboard check first, a "left to buy" count, ticked items under Got it, and Share list; cook mode keeps the screen on and ticks off steps; recipe notes; backup, restore and Send recipe notes in Settings
- Photos shrunk from 19MB to about 9MB, with tiny copies for lists; new photos need `python scripts/shrink-photos.py`
- Freeze report (28 Dec 2026): no real freeze found, worst pause ~0.2s at phone speed (latest Samsung Galaxy, home screen icon, tapping a dinner name on Plan). Fixed taps that did nothing (Shop rows, recipe photos when picking, Randomise with every meal locked), changes lost mid-shuffle, a second open copy overwriting the plan; the app now switches to new versions while out of sight. Not checked on a real phone; if it recurs, ask how long and whether every time
- Week-start day in Settings applies from the next new week and no longer moves the current plan; changing it and back changes nothing. The empty new week appears as soon as the old one is over
- Shop: "Clear / resync this week’s list" never touches the dinner plan; "Finish this week" moved to the bottom of Plan; extras carry over to the next week, sauces and ticks do not
- Fourteen new trial recipes, incl. chicken pad thai (UK ingredient swaps); every recipe has a photo; the new ones use the source recipe's own photo, saved in the app and credited
- Reliability pass: side choice survives reopening, next week's plan is no longer wiped at the changeover, last week's ticks clear, no-repeat works after finishing a week early, settings stick; old scripts and unused code removed; the publish step checks the macros
- Works with no internet: recipes, photos and fonts are all saved on the phone after the first visit; nothing loads from other websites
- Shop: one line per item (spoons join weighed amounts, fresh lemon/lime shows the bottled juice amount beside it)
- Marinating shown beside the cook time (30 min is enough; longer is optional); meat swaps update calories and protein; second meat flagged ("+ Pork")
- Less salt: unsalted stock and butter, added salt capped; soy and fish sauce untouched
- All 67 recipes rebuilt: UK units, checked against originals, 35g+ protein, seasoning scaled with meat (spec in `.scratch/portion-accuracy/`)
- Amounts inside the method scale with portions; portion picker on every recipe page; minimum 2 portions
- Shop rounds part tins and vegetables up
- Plan: tapping the meal name opens the full recipe page, same as Details. Cook mode opens from the button at the bottom of that page
- Selected side carb updates kcal / P/C/F on plan card + recipe detail
- Recipe base macros exclude the side; each option carries its own macros

## Verify

0. Pick dinners, tick items and add an extra on Shop, press Clear / resync this week’s list: dinners stay on Plan, their ingredients are listed unticked, the extra is gone
1. Put chimichurri (or chasseur) on the plan
2. Change Side carb — kcal badge on the card should change
3. Open Details — MacroPanel kcal/carbs should match the selection
4. Shop still lists the chosen side
5. On Plan, tap a meal name — same page as Details (photo, macros, ingredients, method); ← Plan returns
6. Recipes → Keema → switch to lamb: calories change. Cacciatore shows Poultry "+ Pork". Fajitas show "+ 30 min marinate"
7. Recipes → any dish → change Portions: ingredients and method amounts change together
