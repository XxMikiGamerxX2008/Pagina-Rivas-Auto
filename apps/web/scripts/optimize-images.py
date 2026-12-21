#!/usr/bin/env python3
"""Regenerates the WebP assets shipped in public/img and the tab icon.

Usage: python scripts/optimize-images.py

ImageMagick's WebP encoder on this machine ignores -quality, so the pipeline
goes through Pillow, which honours it.
"""

import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src"
IMG = ROOT / "public" / "img"

# Every photo source the pipeline accepts, whatever its original extension.
RASTER_SUFFIXES = (".jpg", ".jpeg", ".png")

# public/img/og-eskina.jpg is the social preview crawler contract: `og:image`
# in index.html points at it and the network cards expect a JPEG there. It is
# the one raster the site keeps; everything else ships as WebP.
OG_IMAGE = ROOT / "public" / "img" / "og-eskina.jpg"

# Banner principal (S1): la foto nocturna del salón vive suelta en la raíz de
# assets-src, fuera de los árboles de stock y de redes, así que se declara por
# nombre. Se publica con los dos anchos que sirve el sitio, tal como los
# referencian index.html, layout.css y hero-banner.js.
BANNER_SOURCES = {"Concesionario_ESKINA_bajo_la_noche_1.png": "banner-eskina-noche"}


def clean_matte(image: "Image.Image", threshold: int = 32) -> "Image.Image":
    """Drops the near-transparent matte the cut-outs carry around the car.

    The client PNGs ship a semi-transparent dark rectangle; it is invisible on
    white and shows as a halo on dark backgrounds.
    """
    alpha = image.getchannel("A").point(lambda value: 0 if value < threshold else value)
    image.putalpha(alpha)
    return image


def publish_favicon(source: Path) -> None:
    """Publishes the traced vector mark as the browser tab icon.

    The SVG is the master: it scales without resampling, has no background, and
    picks its own fill from the browser colour scheme so the same file reads on
    a light and on a dark tab bar. No raster fallback is generated: every
    browser this site targets supports an SVG favicon.
    """
    target = ROOT / "public" / "favicon.svg"
    target.write_text(source.read_text(encoding="utf-8"), encoding="utf-8")
    print(f"{'public/favicon.svg':58} {round(target.stat().st_size / 1024):4} KB")


def source_images(directory: Path) -> list[Path]:
    """Lists the photo sources of a directory in a stable order.

    Accepts PNG and JPEG alike: a straggler dropped into the tree must be
    published as WebP instead of being skipped silently.
    """
    return sorted(
        path
        for path in directory.glob("*")
        if path.is_file() and path.suffix.lower() in RASTER_SUFFIXES
    )


def save_webp(
    source: Path,
    target: Path,
    width: int | None = None,
    quality: int = 72,
    keep: float = 1.0,
) -> None:
    """Writes the WebP derivative; the source under assets-src is never touched.

    `keep` trims the bottom of a social post that carries a caption sticker,
    in memory, at publish time, so a second run publishes the same file again.
    """
    with Image.open(source) as image:
        image.load()
        has_alpha = image.mode in ("RGBA", "LA") or "transparency" in image.info
        image = image.convert("RGBA" if has_alpha else "RGB")
        if has_alpha:
            image = clean_matte(image)
        if keep < 1.0:
            image = image.crop((0, 0, image.width, round(image.height * keep)))
        if width and image.width > width:
            height = round(image.height * width / image.width)
            image = image.resize((width, height), Image.LANCZOS)
        target.parent.mkdir(parents=True, exist_ok=True)
        image.save(target, format="WEBP", quality=quality, method=6, alpha_quality=90)
        print(f"{target.relative_to(ROOT)!s:58} {target.stat().st_size // 1024:4} KB")


def assert_webp_only() -> None:
    """Fails the run when a JPG/PNG is still served from public/.

    S22 asks the site to serve every image as WebP; this guard keeps that true
    when a photo lands in the tree without going through the pipeline. The
    social preview JPEG is the documented exception.
    """
    strays = sorted(
        path.relative_to(ROOT)
        for path in (ROOT / "public").rglob("*")
        if path.is_file()
        and path.suffix.lower() in (".jpg", ".jpeg", ".png")
        and path != OG_IMAGE
    )
    if strays:
        for stray in strays:
            print(f"{stray!s:58} JPG/PNG not allowed", file=sys.stderr)
        raise SystemExit(
            "public/ must serve WebP only (public/img/og-eskina.jpg stays as the "
            "og:image contract): convert the files above or move them out."
        )
    print("public/ serves WebP only (og-eskina.jpg kept for the social preview).")


def main() -> None:
    # Catalog photos: 1200w for the detail page, 600w for the cards.
    for source in source_images(SRC / "ig" / "stock"):
        slug = source.stem
        save_webp(source, IMG / "ig" / "stock" / f"{slug}-1200.webp", 1200, 72)
        save_webp(source, IMG / "ig" / "stock" / f"{slug}-600.webp", 600, 72)

    # Fotos de redes sociales (Instagram/Facebook del cliente): banner grande
    # y fondos de sección. Los reels vienen en vertical con un sticker de
    # subtítulo abajo y algunos posts llevan su texto: REDES_CROPS recorta ese
    # borde al publicar. Las fuentes ya versionadas vienen recortadas y el
    # pipeline no reescribe assets-src, así que solo entra acá una foto nueva
    # que todavía traiga el margen.
    redes_crops: dict[str, float] = {}
    redes_sources = source_images(SRC / "ig" / "redes") + source_images(
        SRC / "ig" / "redes-fb"
    )
    for source in redes_sources:
        keep = redes_crops.get(source.name, 1.0)
        save_webp(
            source, IMG / "ig" / "redes" / f"{source.stem}-1600.webp", 1600, 74, keep
        )
        save_webp(
            source, IMG / "ig" / "redes" / f"{source.stem}-800.webp", 800, 74, keep
        )

    # Banner del salón de noche (S1): 1600w para la franja de escritorio y 800w
    # para el celular, los mismos dos anchos que el resto del banner.
    for source_name, slug in BANNER_SOURCES.items():
        source = SRC / source_name
        save_webp(source, IMG / f"{slug}-1600.webp", 1600, 74)
        save_webp(source, IMG / f"{slug}-800.webp", 800, 74)

    # Fallback silhouette (alpha mask, theme-coloured through CSS).
    save_webp(SRC / "silueta-auto.png", IMG / "silueta-auto.webp", 800, 90)

    # Section backgrounds.
    save_webp(SRC / "advisor.jpg", IMG / "advisor.webp", 1000, 74)

    # Brand masks (alpha only).
    save_webp(SRC / "ig" / "eskina-logo-pro@2x.png", IMG / "ig" / "eskina-logo-pro@2x.webp", 796, 92)
    save_webp(SRC / "logo-fox-white-2026.png", IMG / "logo-fox-white-2026.webp", None, 92)

    # Browser tab icon.
    publish_favicon(SRC / "icono-eskina-super-pro.svg")

    # Nothing but WebP may leave public/ (S22).
    assert_webp_only()


if __name__ == "__main__":
    main()
