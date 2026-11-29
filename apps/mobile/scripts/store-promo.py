#!/usr/bin/env python3
"""Renders the store promo art in every app language: the App Store product page header and search results
images, and the Google Play feature graphic, all opaque RGB PNGs (both stores refuse alpha).
Copy comes from store_copy.py; the Cards show the Pool's own Questions in each language.

usage: python3 scripts/store-promo.py [<out_root>]   (default: the shared store-assets folder; needs Google Chrome for the background)
writes <out_root>/app-store-promo/[<lang>/]{product-page-header-3840x1646,search-results-3840x2560}.png
and <out_root>/play-store-promo/[<lang>/]feature-graphic-1024x500.png, English with no <lang>/ folder."""
import base64, math, os, subprocess, sys, tempfile
from functools import cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.dont_write_bytecode = True  # no __pycache__ beside the scripts
from store_copy import COPY, LANGS, PAIR_LANGUAGE, STORE_ASSETS, Q_BILINGUAL, Q_KNOW_BETTER, Q_TEENAGER, is_rtl, load_font, question

MOBILE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEBSITE = os.path.join(MOBILE, '..', 'website')
OUT = sys.argv[1] if len(sys.argv) > 1 else str(STORE_ASSETS)
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

logo_raw = Image.open(f'{MOBILE}/assets/images/logo.png').convert('RGBA')
logo_src = logo_raw.crop(logo_raw.getbbox())
linen_src = Image.open(f'{MOBILE}/assets/images/linen@3x.png').convert('RGBA')
font_title = f'{MOBILE}/assets/fonts/aptly.ttf'


def website_bg(side):
    # The website's squiggles, lifted from .1 to .14 opacity so they read at store thumbnail scale.
    with open(f'{WEBSITE}/src/assets/images/bg-{side}-large.svg') as f:
        svg = f.read().replace('fill-opacity=".1"', 'fill-opacity=".14"')
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()


@cache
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


def bg(w, h):
    return make_bg(w, h).copy()


def wrap(text, font, max_w):
    """Greedy line breaks: by word, or by character for scripts written without spaces (kept off a line's start: closing punctuation)."""
    if ' ' in text:
        tokens, sep = [], ' '
        for word in text.split(' '):
            if tokens and not any(c.isalnum() for c in word):  # French "connaître ?" keeps its "?"
                tokens[-1] += ' ' + word
            else:
                tokens.append(word)
    else:
        tokens, sep = [], ''
        for ch in text:
            if tokens and ch in '、。，．？！）」』…':
                tokens[-1] += ch
            else:
                tokens.append(ch)
    lines = [tokens[0]]
    for tok in tokens[1:]:
        if font.getlength(lines[-1] + sep + tok) <= max_w:
            lines[-1] += sep + tok
        else:
            lines.append(tok)
    return lines


def make_card(cw, ch, lang, questions, q_scale=0.080, rtl_right=None):
    """A Card showing each Question in turn, a blank line between; the type shrinks until it clears the '?'."""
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
    margin, top, bottom = int(cw * 0.105), int(ch * 0.13), ch - int(cw * 0.25)
    while True:
        qfont = load_font(lang, int(cw * q_scale))
        step = int(cw * (q_scale * 1.37))
        lines = []
        for q in questions:
            lines += ([''] if lines else []) + wrap(q, qfont, cw * 0.635)
        if top + step * len(lines) <= bottom:
            break
        q_scale *= 0.95
    # RTL lines right-align to the block's own edge, or to rtl_right where a Card in front covers the rest.
    block_right = rtl_right or margin + max(draw.textlength(line, font=qfont) for line in lines)
    y = top
    for line in lines:
        x = block_right - draw.textlength(line, font=qfont) if is_rtl(line) else margin
        draw.text((x, y), line, font=qfont, fill=(255, 255, 255, 245))
        y += step
    qm_font = ImageFont.truetype(font_title, int(cw * 0.16))
    draw.text((cw - int(cw * 0.19), ch - int(cw * 0.21)), '?', font=qm_font, fill=(192, 108, 255, 255))
    card.paste(base, (0, 0), mask)
    return card


def visible_right(cw, ch, angle, paste_x, cover_x):
    """Card-local x, a margin short of cover_x, where a Card rotated by angle (CCW) and pasted at paste_x goes under the one in front, at its text's height."""
    rad = math.radians(angle)
    centre = paste_x + (cw * math.cos(rad) + ch * math.sin(rad)) / 2
    dy = ch * 0.2 - ch / 2
    return int((cover_x - cw * 0.105 - centre - dy * math.sin(rad)) / math.cos(rad) + cw / 2)


def fit_font(lang, text, size, max_w):
    font = load_font(lang, size)
    width = font.getlength(text)
    return font if width <= max_w else load_font(lang, int(size * max_w / width))


def paste_with_shadow(canvas, card, xy, blur=42, alpha=165, offset=(0, 18)):
    pad = blur * 2
    sh = Image.new('RGBA', (card.width + pad * 2, card.height + pad * 2), (0, 0, 0, 0))
    sh.paste((8, 0, 20, 255), (pad, pad), card.split()[3].point(lambda p: int(p * (alpha / 255.0))))
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(sh, (xy[0] - pad + offset[0], xy[1] - pad + offset[1]))
    canvas.alpha_composite(card, xy)


def logo(width):
    return logo_src.resize((width, int(logo_src.height * (width / logo_src.width))), Image.Resampling.LANCZOS)


def header(lang, h=1646):
    """Logo, tagline and a two-Card fan on 3840 wide; a taller h centres the same layout vertically."""
    im = bg(3840, h)
    dy = (h - 1646) // 2
    lg = logo(1360)
    ly = (1646 - (lg.height + 250)) // 2 + dy
    im.alpha_composite(lg, (440, ly))
    draw = ImageDraw.Draw(im)
    # Text stops short of the back Card's corner at x=2010.
    draw.text((446, ly + lg.height + 56), COPY[lang]['tagline'],
              font=fit_font(lang, COPY[lang]['tagline'], 76, 1500), fill=(238, 230, 252, 240))
    draw.text((446, ly + lg.height + 172), COPY[lang]['stats'],
              font=fit_font(lang, COPY[lang]['stats'], 54, 1500), fill=(250, 204, 21, 240))
    back = make_card(700, 1020, lang, [question(lang, Q_TEENAGER)], q_scale=0.082,
                     rtl_right=visible_right(700, 1020, 12, 2010, 2610)).rotate(
        12, expand=True, resample=Image.Resampling.BICUBIC)
    paste_with_shadow(im, back, (2010, 290 + dy), blur=36, alpha=130)
    front = make_card(740, 1060, lang, [question(lang, Q_KNOW_BETTER)], q_scale=0.082)
    paste_with_shadow(im, front, (2610, 260 + dy), blur=46, alpha=185)
    return im


def search_results(lang):
    w, h = 3840, 2560
    im = bg(w, h)
    lg = logo(1680)
    im.alpha_composite(lg, ((w - lg.width) // 2, 240))
    draw = ImageDraw.Draw(im)
    tag = COPY[lang]['tag']
    font = fit_font(lang, tag, 90, w - 400)
    tb = draw.textbbox((0, 0), tag, font=font)
    draw.text(((w - (tb[2] - tb[0])) // 2, 240 + lg.height + 54), tag, font=font, fill=(238, 232, 250, 235))
    left = make_card(760, 1100, lang, [question(lang, Q_TEENAGER)],
                     rtl_right=visible_right(760, 1100, 12, 810, (w - 820) // 2)).rotate(
        12, expand=True, resample=Image.Resampling.BICUBIC)
    bilingual = [question(lang, Q_BILINGUAL), question(PAIR_LANGUAGE[lang], Q_BILINGUAL)]
    right = make_card(760, 1100, lang, bilingual).rotate(-12, expand=True, resample=Image.Resampling.BICUBIC)
    paste_with_shadow(im, left, (810, 1140), blur=36, alpha=130)
    paste_with_shadow(im, right, (2205, 1140), blur=36, alpha=130)
    front = make_card(820, 1180, lang, [question(lang, Q_KNOW_BETTER)])
    paste_with_shadow(im, front, ((w - 820) // 2, 1000), blur=52, alpha=195)
    return im


def save(im, folder, lang, name, size=None):
    if size:
        im = im.resize(size, Image.Resampling.LANCZOS)
    path = os.path.join(OUT, folder, '' if lang == 'en' else lang, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = im.convert('RGB')
    im.save(path, 'PNG', optimize=True)
    print(f'{path}: {im.size[0]}x{im.size[1]} {im.mode}')


for lang in LANGS:
    save(header(lang), 'app-store-promo', lang, 'product-page-header-3840x1646.png')
    save(search_results(lang), 'app-store-promo', lang, 'search-results-3840x2560.png')
    # Play's 1024x500 is 2.048:1, so the header's layout on a taller 3840x1875 canvas, scaled down.
    save(header(lang, 1875), 'play-store-promo', lang, 'feature-graphic-1024x500.png', (1024, 500))
