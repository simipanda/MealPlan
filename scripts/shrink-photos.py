"""Make recipe photos phone-sized. Run after adding a photo; safe to run again.

Any photo in recipes.json that is not .webp yet is saved as one (at most 1080px
wide, all a phone can show) and the original removed. Every photo also gets a
small square copy in thumbs/ for the lists.
"""
import json
from pathlib import Path

from PIL import Image, ImageOps

PUBLIC = Path(__file__).resolve().parent.parent / "public"
THUMBS = PUBLIC / "images/recipes/thumbs"
MAX_WIDTH = 1080
THUMB = 168  # 56px on a 3x screen


def open_photo(path: Path) -> Image.Image:
    with Image.open(path) as im:
        return ImageOps.exif_transpose(im).convert("RGB")


def main() -> None:
    book = PUBLIC / "recipes.json"
    text = book.read_bytes().decode("utf-8")
    THUMBS.mkdir(exist_ok=True)
    originals = set()
    for image in sorted({r["image"] for r in json.loads(text) if r.get("image")}):
        source = PUBLIC / image
        small = source.with_suffix(".webp")
        thumb = THUMBS / small.name
        if source != small:
            photo = open_photo(source)
            ImageOps.fit(photo, (THUMB, THUMB), Image.LANCZOS).save(thumb, quality=75, method=6)
            if photo.width > MAX_WIDTH:
                height = round(photo.height * MAX_WIDTH / photo.width)
                photo = photo.resize((MAX_WIDTH, height), Image.LANCZOS)
            photo.save(small, quality=74, method=6)
            text = text.replace(f'"{image}"', f'"{image.rsplit(".", 1)[0]}.webp"')
            originals.add(source)
        elif not thumb.exists():
            ImageOps.fit(open_photo(small), (THUMB, THUMB), Image.LANCZOS).save(thumb, quality=75, method=6)
    book.write_bytes(text.encode("utf-8"))
    for source in originals:
        source.unlink()
    print(f"{len(originals)} photos shrunk")


if __name__ == "__main__":
    main()
