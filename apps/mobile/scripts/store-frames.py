#!/usr/bin/env python3
"""Render App Store / Play Store framed screenshots from raw device captures, in every app language.

Usage:
  python3 apps/mobile/scripts/store-frames.py <device_dir> [output_dir]

Example:
  python3 apps/mobile/scripts/store-frames.py iphone-6.5

<device_dir> is a folder name in the shared store-assets folder (scripts/store-assets-dir.sh), or an absolute path.
Frames English captures at <device_dir>/NN-*.png and each language's at <device_dir>/<lang>/NN-*.png
(the layout capture-screenshots.sh writes), each with its own language's copy from store_copy.py.
Writes RGB PNGs (no alpha channel) at the exact pixel dimensions of each input into a parallel tree,
`<store-assets>/framed/<device>/[<lang>/]` by default, or `[output_dir]/[<lang>/]` when provided.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.dont_write_bytecode = True  # no __pycache__ beside the scripts
from store_copy import COPY, LANGS, STORE_ASSETS, is_rtl, load_font

THEMES = {"01-card": "dark", "02-bilingual": "dark", "03-tabletop": "light", "04-share": "dark"}


def lerp_rgb(c0: tuple[int, int, int], c1: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        int(round(c0[0] + (c1[0] - c0[0]) * t)),
        int(round(c0[1] + (c1[1] - c0[1]) * t)),
        int(round(c0[2] + (c1[2] - c0[2]) * t)),
    )


def make_gradient_bg(w: int, h: int, theme: str) -> Image.Image:
    """Create a smooth vertical poster gradient matching the WhoCards store theme."""
    # Render a 1xH vertical strip and stretch horizontally for speed & zero banding.
    strip = Image.new("RGBA", (1, h))
    px = strip.load()
    assert px is not None
    if theme == "light":
        top = (0xF3, 0xEC, 0xFB)
        bot = (0xE4, 0xD6, 0xF5)
        for y in range(h):
            t = y / max(1, h - 1)
            r, g, b = lerp_rgb(top, bot, t)
            px[0, y] = (r, g, b, 255)
    else:
        c0 = (0x2D, 0x1B, 0x4E)
        c1 = (0x14, 0x08, 0x26)
        c2 = (0x08, 0x00, 0x1A)
        mid = int(h * 0.58)
        for y in range(h):
            if y <= mid:
                t = y / max(1, mid)
                r, g, b = lerp_rgb(c0, c1, t)
            else:
                t = (y - mid) / max(1, h - 1 - mid)
                r, g, b = lerp_rgb(c1, c2, t)
            px[0, y] = (r, g, b, 255)
    return strip.resize((w, h), Image.Resampling.BILINEAR)


def draw_tracked_centered(
    draw: ImageDraw.ImageDraw,
    text: str,
    y: int,
    canvas_w: int,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: float,
) -> int:
    # Per-character tracking would undo the bidi reordering, so RTL text is drawn as one run, untracked.
    if is_rtl(text):
        total_w = draw.textlength(text, font=font)
        draw.text(((canvas_w - total_w) / 2.0, y), text, font=font, fill=fill)
    else:
        widths = [draw.textlength(ch, font=font) for ch in text]
        total_w = sum(widths) + tracking * max(0, len(text) - 1)
        x = (canvas_w - total_w) / 2.0
        for ch, cw in zip(text, widths):
            draw.text((x, y), ch, font=font, fill=fill)
            x += cw + tracking
    assert total_w <= canvas_w * 0.9, f"eyebrow too wide for the frame: {text!r}"
    bbox = draw.textbbox((0, 0), text, font=font)
    return y + (bbox[3] - bbox[1])


def render_frame(src_path: Path, dst_path: Path, lang: str) -> tuple[int, int]:
    raw = Image.open(src_path).convert("RGBA")
    w, h = raw.size
    eyebrow, headline = COPY[lang]["frames"][src_path.stem]
    theme = THEMES[src_path.stem]
    is_light = theme == "light"

    canvas = make_gradient_bg(w, h, theme)
    draw = ImageDraw.Draw(canvas)

    # Typography block at top
    top_pad = int(h * 0.052)
    # The open iPhone Duo's frames are landscape, so type and corners scale off the short side.
    short = min(w, h)
    eyebrow_size = max(16, int(short * 0.031))
    eyebrow_font = load_font(lang, eyebrow_size)
    eyebrow_color = (0x6B, 0x21, 0xA8, 255) if is_light else (0xFA, 0xCC, 0x15, 255)
    y = draw_tracked_centered(
        draw,
        eyebrow.upper(),
        top_pad,
        w,
        eyebrow_font,
        eyebrow_color,
        tracking=eyebrow_size * 0.08,
    )

    y += int(h * 0.015)

    headline_size = max(24, int(short * 0.068))
    headline_font = load_font(lang, headline_size)
    headline_color = (0x1A, 0x0B, 0x2E, 255) if is_light else (0xFF, 0xFF, 0xFF, 255)
    line_step = int(headline_size * 1.18)
    lines = headline.split("\n")
    assert len(lines) <= 2, f"headline over two lines: {headline!r}"
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=headline_font)
        lw = bbox[2] - bbox[0]
        assert lw <= w * 0.9, f"headline line too wide for the frame: {line!r}"
        draw.text(((w - lw) / 2.0, y), line, font=headline_font, fill=headline_color)
        y += line_step

    # Phone frame geometry: fit cleanly in remaining space, preserving raw aspect ratio
    phone_top = y + int(h * 0.028)
    bottom_pad = int(h * 0.036)
    max_phone_h = h - phone_top - bottom_pad
    max_phone_w = int(w * 0.82)

    scale = min(max_phone_w / w, max_phone_h / h)
    screen_w = int(round(w * scale))
    screen_h = int(round(h * scale))

    bezel = max(4, int(round(screen_w * 0.014)))
    phone_w = screen_w + bezel * 2
    phone_h = screen_h + bezel * 2
    outer_r = int(round(min(phone_w, phone_h) * 0.115))
    inner_r = max(4, outer_r - bezel)

    phone_x = (w - phone_w) // 2
    phone_y = phone_top + (max_phone_h - phone_h) // 2

    # Soft drop shadow behind phone
    shadow_blur = max(12, int(w * 0.032))
    shadow_pad = shadow_blur * 2
    shadow_layer = Image.new(
        "RGBA", (phone_w + shadow_pad * 2, phone_h + shadow_pad * 2), (0, 0, 0, 0)
    )
    sdraw = ImageDraw.Draw(shadow_layer)
    shadow_color = (45, 27, 78, 70) if is_light else (0, 0, 0, 150)
    sdraw.rounded_rectangle(
        [(shadow_pad, shadow_pad), (shadow_pad + phone_w - 1, shadow_pad + phone_h - 1)],
        radius=outer_r,
        fill=shadow_color,
    )
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(shadow_blur))
    canvas.alpha_composite(
        shadow_layer,
        (phone_x - shadow_pad, phone_y - shadow_pad + int(h * 0.010)),
    )

    # Phone bezel + clipped screen
    phone_img = Image.new("RGBA", (phone_w, phone_h), (0, 0, 0, 0))
    outer_mask = Image.new("L", (phone_w, phone_h), 0)
    ImageDraw.Draw(outer_mask).rounded_rectangle(
        [(0, 0), (phone_w - 1, phone_h - 1)], radius=outer_r, fill=255
    )
    bezel_bg = Image.new("RGBA", (phone_w, phone_h), (12, 6, 26, 255))
    phone_img.paste(bezel_bg, (0, 0), outer_mask)

    resized_screen = raw.resize((screen_w, screen_h), Image.Resampling.LANCZOS)
    inner_mask = Image.new("L", (screen_w, screen_h), 0)
    ImageDraw.Draw(inner_mask).rounded_rectangle(
        [(0, 0), (screen_w - 1, screen_h - 1)], radius=inner_r, fill=255
    )
    phone_img.paste(resized_screen, (bezel, bezel), inner_mask)

    # Subtle outer rim stroke
    rim_width = max(2, int(round(w * 0.004)))
    rim_color = (45, 27, 78, 56) if is_light else (255, 255, 255, 52)
    ImageDraw.Draw(phone_img).rounded_rectangle(
        [(rim_width // 2, rim_width // 2), (phone_w - 1 - rim_width // 2, phone_h - 1 - rim_width // 2)],
        radius=outer_r,
        outline=rim_color,
        width=rim_width,
    )

    canvas.alpha_composite(phone_img, (phone_x, phone_y))

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(dst_path, "PNG", optimize=True)
    return (w, h)


def main(argv: list[str]) -> int:
    if len(argv) < 2 or len(argv) > 3:
        print(f"Usage: {argv[0]} <device_dir> [output_dir]", file=sys.stderr)
        return 2

    raw_dir = (STORE_ASSETS / argv[1]).resolve()
    if not raw_dir.is_dir():
        print(f"Error: input folder not found: {raw_dir}", file=sys.stderr)
        return 1

    out_dir = Path(argv[2]).resolve() if len(argv) == 3 else raw_dir.parent / "framed" / raw_dir.name
    sets = [("en", raw_dir, out_dir)] + [
        (lang, raw_dir / lang, out_dir / lang) for lang in LANGS if (raw_dir / lang).is_dir()
    ]

    rendered = 0
    for lang, src_dir, dst_dir in sets:
        for src in sorted(src_dir.glob("*.png")):
            if src.stem not in THEMES:
                print(f"  skip {lang}/{src.name} (not a store frame: {list(THEMES)})")
                continue
            dst = dst_dir / src.name
            w, h = render_frame(src, dst, lang)
            print(f"  ✓ {lang} {dst.name} {w}x{h} RGB -> {dst}")
            rendered += 1

    if rendered == 0:
        print(f"Error: no store frames ({list(THEMES)}) in {raw_dir} or its language folders", file=sys.stderr)
        return 1

    print(f"✓ wrote {rendered} framed screenshots to {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
