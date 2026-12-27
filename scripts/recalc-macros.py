"""Work out per-portion macros for every recipe from its ingredients.

    python scripts/recalc-macros.py          update public/recipes.json
    python scripts/recalc-macros.py --check  change nothing; fail if the book is out of date

Values come from scripts/nutrition.json (per 100g as bought). `unitG` is the
weight of one each / tin (drained) / clove / tablespoon.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOOK = ROOT / "public" / "recipes.json"
FOODS = json.loads((ROOT / "scripts" / "nutrition.json").read_text(encoding="utf-8"))
PROTEIN_FLOOR = 35


def grams(ingredient: dict) -> float:
    qty, unit = ingredient["qty"], ingredient["unit"]
    if qty is None or unit in ("toTaste", "pinch"):
        return 0
    if unit in ("g", "ml"):
        return qty
    unit_g = FOODS[ingredient["name"]]["unitG"]
    return qty * unit_g / (3 if unit == "tsp" else 1)


def per_portion(ingredients: list[dict], portions: int) -> dict:
    total = {"protein": 0.0, "carbs": 0.0, "fat": 0.0}
    for ingredient in ingredients:
        weight = grams(ingredient)
        for macro in total:
            total[macro] += FOODS[ingredient["name"]][macro] * weight / 100
    p, c, f = (round(total[m] / portions) for m in ("protein", "carbs", "fat"))
    return {
        "caloriesPerPortion": 4 * p + 4 * c + 9 * f,
        "proteinPerPortionG": p,
        "carbsPerPortionG": c,
        "fatPerPortionG": f,
    }


def indulgence(kcal: int) -> str:
    return "light" if kcal <= 499 else "medium" if kcal <= 650 else "rich"


def swap_ingredients(recipe: dict, option: str) -> list[dict]:
    """The same grams with the swapped meat, named as `rewriteMeatName` does."""
    label = recipe["proteinOptionLabels"][option]
    noun = re.sub(r"\s*\b(mince|strips)\b", "", label, flags=re.I).lower()
    swapped = []
    for ingredient in recipe["ingredients"]:
        name = re.sub(
            r"\b(beef|pork|turkey|chicken|lamb) (mince|stir-fry strips)\b",
            rf"{noun} \2",
            ingredient["name"],
            flags=re.I,
        )
        if noun == "lamb":
            name = name.replace("(5% fat)", "(10% fat)")
        swapped.append({**ingredient, "name": name[0].upper() + name[1:]})
    return swapped


def main() -> None:
    recipes = json.loads(BOOK.read_text(encoding="utf-8"))
    for recipe in recipes:
        portions = recipe["basePortions"]
        recipe.update(per_portion(recipe["ingredients"], portions))
        sides = recipe.get("carbSideOptions", [])
        for side in sides:
            side.update(per_portion(side["ingredients"], portions))
        first_side = sides[0]["caloriesPerPortion"] if sides else 0
        recipe["indulgence"] = indulgence(recipe["caloriesPerPortion"] + first_side)
        swaps = {
            option: per_portion(swap_ingredients(recipe, option), portions)
            for option in recipe.get("proteinOptions", [])
            if option != recipe["protein"]
        }
        for macros in swaps.values():
            macros["indulgence"] = indulgence(macros["caloriesPerPortion"] + first_side)
        if swaps:
            recipe["proteinMacros"] = swaps
        weakest = min(
            m["proteinPerPortionG"] for m in (recipe, *swaps.values())
        ) + min((s["proteinPerPortionG"] for s in sides), default=0)
        if recipe.get("catalog") != "sauce" and weakest < PROTEIN_FLOOR:
            print(f"Under {PROTEIN_FLOOR}g protein: {recipe['id']} ({weakest}g)")
    updated = json.dumps(recipes, ensure_ascii=False, indent=2) + "\n"
    if "--check" not in sys.argv:
        BOOK.write_text(updated, encoding="utf-8", newline="\n")
    elif updated != BOOK.read_text(encoding="utf-8"):
        sys.exit("Macros are out of date. Run: python scripts/recalc-macros.py")


if __name__ == "__main__":
    main()
