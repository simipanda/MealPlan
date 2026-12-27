# Portion accuracy

Status: ready-for-agent

## Problem Statement

Changing portions scales the ingredients list, but the method keeps fixed amounts, some ingredients have no usable amount, several conversions from the original recipe are wrong, and stated protein counts bone as meat.

## Solution

Pick any portion count from 2 up on any recipe. Ingredients, method, side carb and shop all agree, taste like the original, and give at least 35g protein a plate.

## User Stories

1. As a cook, I want to pick portions on any recipe page, so that I can see amounts without planning it first.
2. As a cook, I want amounts in the method to match the ingredients list, so that I never follow two numbers.
3. As a cook, I want sauce, stock and seasoning to rise with the meat, so that flavour matches the original.
4. As a cook, I want UK units (g, ml, tsp, tbsp, 400g tins), so that nothing needs converting.
5. As a shopper, I want part tins and part vegetables rounded up, so that I buy enough.
6. As a cook, I want the side carb's amount on the recipe, so that I know how much to cook.
7. As a household, we want 35g protein minimum per dinner from edible meat, so that portions are honest.
8. As a cook, I want no-link recipes to have full amounts for a balanced adult plate.

## Implementation Decisions

- Minimum is 2 portions.
- An ingredient may have a `key`. Method steps refer to amounts as `{key}`, `{key*1/2}` for part of it, or `{300ml}` for something not shopped for (water).
- Ingredients marked `whole` (eggs, bay leaves) round to whole ones.
- Tins are 400g. The recipe shows the exact weight; the shop rounds up.
- Where the original gives under 35g protein, meat, sauce, stock and seasoning rise by the same factor. Plain pasta or rice stays at a normal serving. In one-pot rice dishes, liquid stays matched to the rice.
- Bone-in cuts are listed at bought weight, with protein counted on the edible part only.
- Macros are calculated from a nutrition table in the repo, never typed by hand.

## Testing Decisions

- Seams: amount formatting, method scaling, shop lines, and the published recipe book checked as data at 2, 4 and 6 portions.

## Out of Scope

- Cooking times and pan sizes do not change with portions.

## Further Notes

Tuscan chicken, simple lasagne and air fryer chimichangas were corrected from ingredients Sim pasted. House changes noted in `recipes/*.md` are kept.
