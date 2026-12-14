"""
Actualiza automáticamente el rollo fotográfico de la invitación.

Uso:
  1. Copia tus fotos (.jpg, .jpeg, .png, .webp) dentro de la carpeta `fotos/`.
  2. Ejecuta:  python actualizar_fotos.py
  3. El script lee la fecha EXIF de cada foto (o su fecha de archivo), las ordena
     de la más antigua a la más reciente, las optimiza para cargar rápido en celular
     en `fotos/web/` y actualiza `fotos/photos.json`.
  4. Sube los cambios con:  git add . && git commit -m "Actualizar fotos" && git push
"""

import json
import os
import re
from datetime import datetime
from pathlib import Path
from PIL import Image, ImageOps, ExifTags

ROOT = Path(__file__).resolve().parent
FOTOS_DIR = ROOT / "fotos"
WEB_DIR = FOTOS_DIR / "web"
MANIFEST_PATH = FOTOS_DIR / "photos.json"
VALID_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_SIDE = 1400
JPEG_QUALITY = 84

EXIF_DATE_TAGS = {
    k for k, v in ExifTags.TAGS.items()
    if v in ("DateTimeOriginal", "DateTimeDigitized", "DateTime")
}


def get_photo_datetime(path: Path) -> datetime:
    try:
        with Image.open(path) as img:
            exif = img.getexif()
            if exif:
                for tag_id in EXIF_DATE_TAGS:
                    val = exif.get(tag_id)
                    if val:
                        return datetime.strptime(str(val).strip()[:19], "%Y:%m:%d %H:%M:%S")
    except Exception:
        pass

    # Try YYYYMMDD or YYYY-MM-DD in filename
    m = re.search(r"(20\d{2})[-_]?(\d{2})[-_]?(\d{2})", path.stem)
    if m:
        try:
            return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        except ValueError:
            pass

    return datetime.fromtimestamp(path.stat().st_mtime)


def main():
    candidates = [
        p for p in FOTOS_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in VALID_EXTS
    ]
    if not candidates:
        print("No se encontraron fotos en la carpeta 'fotos/'. Agrega archivos JPG/PNG/WEBP allí y vuelve a ejecutar.")
        return

    items = [(get_photo_datetime(p), p) for p in candidates]
    items.sort(key=lambda t: (t[0], t[1].name.lower()))

    WEB_DIR.mkdir(parents=True, exist_ok=True)
    for old in WEB_DIR.glob("*.jpg"):
        old.unlink()

    manifest_photos = []
    for idx, (dt, src_path) in enumerate(items, start=1):
        out_name = f"foto-{idx:02d}.jpg"
        out_path = WEB_DIR / out_name
        with Image.open(src_path) as img:
            img = ImageOps.exif_transpose(img).convert("RGB")
            img.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
            img.save(out_path, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)

        manifest_photos.append({
            "order": idx,
            "src": f"fotos/web/{out_name}",
            "date": dt.strftime("%Y-%m-%d"),
            "label": f"Foto {idx:02d}",
            "caption": dt.strftime("%d/%m/%Y"),
        })

    MANIFEST_PATH.write_text(
        json.dumps({"order": "oldest-to-newest", "photos": manifest_photos}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Listo: {len(manifest_photos)} fotos optimizadas y ordenadas de la más antigua a la más reciente.")


if __name__ == "__main__":
    main()
