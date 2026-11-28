#!/usr/bin/env python3
"""Renders the store promo art: the App Store product page header and search results images,
and the Google Play feature graphic, all opaque RGB PNGs (both stores refuse alpha).

usage: python3 scripts/store-promo.py [<out_root>]   (default store-assets; needs Google Chrome for the background)
writes <out_root>/app-store-promo/{product-page-header-3840x1646,search-results-3840x2560}.png
and <out_root>/play-store-promo/feature-graphic-1024x500.png."""
import base64, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

MOBILE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEBSITE = os.path.join(MOBILE, '..', 'website')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(MOBILE, 'store-assets')
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

logo_raw = Image.open(f'{MOBILE}/assets/images/logo.png').convert('RGBA')
logo_src = logo_raw.crop(logo_raw.getbbox())
linen_src = Image.open(f'{MOBILE}/assets/images/linen@3x.png').convert('RGBA')
font_title = f'{MOBILE}/assets/fonts/aptly.ttf'
font_sans = f'{MOBILE}/assets/fonts/golos-text.ttf'


def website_bg(side):
    # The website's squiggles, lifted from .1 to .14 opacity so they read at store thumbnail scale.
    with open(f'{WEBSITE}/src/assets/images/bg-{side}-large.svg') as f:
        svg = f.read().replace('fill-opacity=".1"', 'fill-opacity=".14"')
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()


def make_bg(w, h):
    with tempfile.TemporaryDirectory() as tmp:
        html, png = f'{tmp}/bg.html', f'{tmp}/bg.png'
        with open(html, 'w') as f:
            f.write(f"""<!doctype html><html><body style="margin:0;width:{w}px;height:{h}px;overflow:hidden;position:relative;background:#0d051f;">
      <img src="{website_bg('left')}" style="position:absolute;top:0;left:-10%;height:110%;width:auto;" />
      <img src="{website_bg('right')}" style="position:absolute;top:0;right:-10%;height:110%;width:auto;" />
    </body></html>""")
        # Chrome's teardown watchdog can exit non-zero after writing the PNG, so the size check below is the gate.
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                        f'--window-size={w},{h}', f'--screenshot={png}', f'file://{html}'],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(png).convert('RGBA')
    assert im.size == (w, h), im.size
    return im


def make_card(cw, ch, question_lines, q_scale=0.080):
    card = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    mask = Image.new('L', (cw, ch), 0)
    radius = int(cw * 0.06)
    ImageDraw.Draw(mask).rounded_rectangle([(0, 0), (cw - 1, ch - 1)], radius=radius, fill=255)
    base = Image.new('RGBA', (cw, ch), (28, 26, 36, 255))
    scale = max(cw / linen_src.width, ch / linen_src.height)
    lt = linen_src.resize((int(linen_src.width * scale), int(linen_src.height * scale)), Image.Resampling.LANCZOS)
    lt = lt.crop((0, 0, cw, ch))
    lt.putalpha(lt.split()[3].point(lambda p: int(p * 0.22)))
    base.alpha_composite(lt)
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle([(2, 2), (cw - 3, ch - 3)], radius=radius, outline=(255, 255, 255, 38), width=3)
    qfont = ImageFont.truetype(font_sans, int(cw * q_scale))
    y = int(ch * 0.13)
    for line in question_lines:
        draw.text((int(cw * 0.105), y), line, font=qfont, fill=(255, 255, 255, 245))
        y += int(cw * (q_scale * 1.37))
    qm_font = ImageFont.truetype(font_title, int(cw * 0.16))
    draw.text((cw - int(cw * 0.19), ch - int(cw * 0.21)), '?', font=qm_font, fill=(192, 108, 255, 255))
    card.paste(base, (0, 0), mask)
    return card


def paste_with_shadow(canvas, card, xy, blur=42, alpha=165, offset=(0, 18)):
    pad = blur * 2
    sh = Image.new('RGBA', (card.width + pad * 2, card.height + pad * 2), (0, 0, 0, 0))
    sh.paste((8, 0, 20, 255), (pad, pad), card.split()[3].point(lambda p: int(p * (alpha / 255.0))))
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(sh, (xy[0] - pad + offset[0], xy[1] - pad + offset[1]))
    canvas.alpha_composite(card, xy)


def logo(width):
    return logo_src.resize((width, int(logo_src.height * (width / logo_src.width))), Image.Resampling.LANCZOS)


KNOW_BETTER = ['Who in your', 'friend or family', 'circle would you', 'like to know', 'better?']
TEENAGER = ['How were you', 'as a teenager?']


def header(h=1646):
    """Logo, tagline and a two-Card fan on 3840 wide; a taller h centres the same layout vertically."""
    im = make_bg(3840, h)
    dy = (h - 1646) // 2
    lg = logo(1360)
    ly = (1646 - (lg.height + 250)) // 2 + dy
    im.alpha_composite(lg, (440, ly))
    draw = ImageDraw.Draw(im)
    draw.text((446, ly + lg.height + 56), 'Real conversations, one card at a time.',
              font=ImageFont.truetype(font_sans, 76), fill=(238, 230, 252, 240))
    draw.text((446, ly + lg.height + 172), '66 curated cards  ·  14 languages  ·  Free',
              font=ImageFont.truetype(font_sans, 54), fill=(250, 204, 21, 240))
    back = make_card(700, 1020, TEENAGER, q_scale=0.082).rotate(12, expand=True, resample=Image.Resampling.BICUBIC)
    paste_with_shadow(im, back, (2010, 290 + dy), blur=36, alpha=130)
    paste_with_shadow(im, make_card(740, 1060, KNOW_BETTER, q_scale=0.082), (2610, 260 + dy), blur=46, alpha=185)
    return im


def search_results():
    w, h = 3840, 2560
    im = make_bg(w, h)
    lg = logo(1680)
    im.alpha_composite(lg, ((w - lg.width) // 2, 240))
    draw = ImageDraw.Draw(im)
    font = ImageFont.truetype(font_sans, 90)
    tag = 'Better questions. Real conversations.'
    tb = draw.textbbox((0, 0), tag, font=font)
    draw.text(((w - (tb[2] - tb[0])) // 2, 240 + lg.height + 54), tag, font=font, fill=(238, 232, 250, 235))
    left = make_card(760, 1100, TEENAGER).rotate(12, expand=True, resample=Image.Resampling.BICUBIC)
    right = make_card(760, 1100, ['How do you', 'like to be', 'loved?', '', '¿Cómo te gusta', 'ser querido?']).rotate(
        -12, expand=True, resample=Image.Resampling.BICUBIC)
    paste_with_shadow(im, left, (810, 1140), blur=36, alpha=130)
    paste_with_shadow(im, right, (2205, 1140), blur=36, alpha=130)
    paste_with_shadow(im, make_card(820, 1180, KNOW_BETTER), ((w - 820) // 2, 1000), blur=52, alpha=195)
    return im


def save(im, name, size=None):
    if size:
        im = im.resize(size, Image.Resampling.LANCZOS)
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = im.convert('RGB')
    im.save(path, 'PNG', optimize=True)
    print(f'{path}: {im.size[0]}x{im.size[1]} {im.mode}')


save(header(), 'app-store-promo/product-page-header-3840x1646.png')
save(search_results(), 'app-store-promo/search-results-3840x2560.png')
# Play's 1024x500 is 2.048:1, so the header's layout on a taller 3840x1875 canvas, scaled down.
save(header(1875), 'play-store-promo/feature-graphic-1024x500.png', (1024, 500))
