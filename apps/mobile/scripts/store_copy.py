"""Store marketing copy in the app's 14 languages, shared by store-frames.py and store-promo.py.

Store terms follow the app's catalogs (src/i18n): Tabletop is settings.tabletop, the counts follow home.count.
Each language renders in one face: the app's own (golos-text, or the bundled Noto subset the Questions use),
else a macOS system face that covers every string; font_for() fails if none does.
"""

from __future__ import annotations

import json
import subprocess
import unicodedata
from functools import cache
from pathlib import Path

from PIL import ImageFont

MOBILE = Path(__file__).resolve().parent.parent
FONTS = MOBILE / 'assets' / 'fonts'
POOL = json.loads((MOBILE.parent.parent / 'packages' / 'decks' / 'src' / 'pool' / 'questions.json').read_text())
STORE_ASSETS = Path(subprocess.check_output([MOBILE / 'scripts' / 'store-assets-dir.sh'], text=True).strip())

LANGS = ['da', 'de', 'en', 'es', 'fr', 'he', 'hu', 'jp', 'pl', 'pt', 'pt-br', 'ro', 'sr', 'zh']

# Mirror of PAIR_LANGUAGE in e2e/store-screens.e2e.ts: the second language on the bilingual Card.
PAIR_LANGUAGE = {lang: 'en' for lang in LANGS} | {'en': 'es', 'pt': 'es', 'pt-br': 'es'}

# Pool IDs the store art shows, as in e2e/store-screens.e2e.ts.
Q_KNOW_BETTER, Q_BILINGUAL, Q_TEENAGER = 59, 11, 56

# frames: eyebrow + two-line headline per capture; tagline/stats: product page header; tag: search results.
COPY: dict[str, dict] = {
    'en': {
        'frames': {
            '01-card': ('66 curated cards', 'Better questions.\nReal talks.'),
            '02-bilingual': ('14 languages', 'Two languages,\none phone'),
            '03-tabletop': ('Tabletop', 'Readable from\nboth sides'),
            '04-share': ('Ask anyone', 'Send a question\nto someone'),
        },
        'tagline': 'Real conversations, one card at a time.',
        'stats': '66 curated cards  ·  14 languages  ·  Free',
        'tag': 'Better questions. Real conversations.',
    },
    'da': {
        'frames': {
            '01-card': ('66 udvalgte kort', 'Bedre spørgsmål.\nÆgte samtaler.'),
            '02-bilingual': ('14 sprog', 'To sprog,\nén telefon'),
            '03-tabletop': ('Bordtilstand', 'Kan læses fra\nbegge sider'),
            '04-share': ('Spørg hvem som helst', 'Send et spørgsmål\ntil en anden'),
        },
        'tagline': 'Ægte samtaler, ét kort ad gangen.',
        'stats': '66 udvalgte kort  ·  14 sprog  ·  Gratis',
        'tag': 'Bedre spørgsmål. Ægte samtaler.',
    },
    'de': {
        'frames': {
            '01-card': ('66 ausgewählte Karten', 'Bessere Fragen.\nEchte Gespräche.'),
            '02-bilingual': ('14 Sprachen', 'Zwei Sprachen,\nein Handy'),
            '03-tabletop': ('Tischmodus', 'Von beiden Seiten\nlesbar'),
            '04-share': ('Frag, wen du willst', 'Schick jemandem\neine Frage'),
        },
        'tagline': 'Echte Gespräche, Karte für Karte.',
        'stats': '66 ausgewählte Karten  ·  14 Sprachen  ·  Kostenlos',
        'tag': 'Bessere Fragen. Echte Gespräche.',
    },
    'es': {
        'frames': {
            '01-card': ('66 cartas seleccionadas', 'Mejores preguntas.\nCharlas de verdad.'),
            '02-bilingual': ('14 idiomas', 'Dos idiomas,\nun teléfono'),
            '03-tabletop': ('Modo mesa', 'Se lee desde\nambos lados'),
            '04-share': ('Pregunta a quien quieras', 'Envía una pregunta\na alguien'),
        },
        'tagline': 'Conversaciones reales, una carta a la vez.',
        'stats': '66 cartas seleccionadas  ·  14 idiomas  ·  Gratis',
        'tag': 'Mejores preguntas. Conversaciones reales.',
    },
    'fr': {
        'frames': {
            '01-card': ('66 cartes sélectionnées', 'Les bonnes questions.\nDe vrais échanges.'),
            '02-bilingual': ('14 langues', 'Deux langues,\nun seul téléphone'),
            '03-tabletop': ('Mode table', 'Lisible des\ndeux côtés'),
            '04-share': ('Demande à qui tu veux', 'Envoie une question\nà quelqu’un'),
        },
        'tagline': 'De vraies conversations, une carte à la fois.',
        'stats': '66 cartes sélectionnées  ·  14 langues  ·  Gratuit',
        'tag': 'De meilleures questions. De vraies conversations.',
    },
    'he': {
        'frames': {
            '01-card': ('66 קלפים נבחרים', 'שאלות טובות יותר.\nשיחות אמיתיות.'),
            '02-bilingual': ('14 שפות', 'שתי שפות,\nטלפון אחד'),
            '03-tabletop': ('מצב שולחן', 'קריא משני\nהצדדים'),
            '04-share': ('לשאול כל אחד', 'לשלוח שאלה\nלמישהו'),
        },
        'tagline': 'שיחות אמיתיות, קלף אחד בכל פעם.',
        'stats': '66 קלפים נבחרים  ·  14 שפות  ·  חינם',
        'tag': 'שאלות טובות יותר. שיחות אמיתיות.',
    },
    'hu': {
        'frames': {
            '01-card': ('66 válogatott kártya', 'Jobb kérdések.\nIgazi beszélgetések.'),
            '02-bilingual': ('14 nyelv', 'Két nyelv,\negy telefon'),
            '03-tabletop': ('Asztali mód', 'Mindkét oldalról\nolvasható'),
            '04-share': ('Bárkit megkérdezhetsz', 'Küldj egy kérdést\nvalakinek'),
        },
        'tagline': 'Igazi beszélgetések, kártyáról kártyára.',
        'stats': '66 válogatott kártya  ·  14 nyelv  ·  Ingyenes',
        'tag': 'Jobb kérdések. Igazi beszélgetések.',
    },
    'jp': {
        'frames': {
            '01-card': ('厳選カード66枚', 'より良い質問で\n本音の会話を'),
            '02-bilingual': ('14言語', '2つの言語を\n1台のスマホで'),
            '03-tabletop': ('テーブルモード', '向かい合っても\n読みやすい'),
            '04-share': ('誰にでも聞ける', '誰かに質問を\n送ろう'),
        },
        'tagline': 'カード1枚から、本音の会話を。',
        'stats': '厳選カード66枚  ·  14言語  ·  無料',
        'tag': 'より良い質問で、本音の会話を。',
    },
    'pl': {
        'frames': {
            '01-card': ('66 wybranych kart', 'Lepsze pytania.\nPrawdziwe rozmowy.'),
            '02-bilingual': ('14 języków', 'Dwa języki,\njeden telefon'),
            '03-tabletop': ('Tryb stołowy', 'Czytelne\nz obu stron'),
            '04-share': ('Zapytaj, kogo chcesz', 'Wyślij komuś\npytanie'),
        },
        'tagline': 'Prawdziwe rozmowy, karta po karcie.',
        'stats': '66 wybranych kart  ·  14 języków  ·  Za darmo',
        'tag': 'Lepsze pytania. Prawdziwe rozmowy.',
    },
    'pt': {
        'frames': {
            '01-card': ('66 cartas escolhidas', 'Melhores perguntas.\nConversas a sério.'),
            '02-bilingual': ('14 idiomas', 'Dois idiomas,\num só telemóvel'),
            '03-tabletop': ('Modo mesa', 'Lê-se dos\ndois lados'),
            '04-share': ('Pergunta a quem quiseres', 'Envia uma pergunta\na alguém'),
        },
        'tagline': 'Conversas a sério, uma carta de cada vez.',
        'stats': '66 cartas escolhidas  ·  14 idiomas  ·  Grátis',
        'tag': 'Melhores perguntas. Conversas a sério.',
    },
    'pt-br': {
        'frames': {
            '01-card': ('66 cartas selecionadas', 'Perguntas melhores.\nConversas de verdade.'),
            '02-bilingual': ('14 idiomas', 'Dois idiomas,\num só celular'),
            '03-tabletop': ('Modo mesa', 'Dá para ler dos\ndois lados'),
            '04-share': ('Pergunte a quem quiser', 'Envie uma pergunta\npara alguém'),
        },
        'tagline': 'Conversas de verdade, uma carta de cada vez.',
        'stats': '66 cartas selecionadas  ·  14 idiomas  ·  Grátis',
        'tag': 'Perguntas melhores. Conversas de verdade.',
    },
    'ro': {
        'frames': {
            '01-card': ('66 de cărți alese', 'Întrebări mai bune.\nDiscuții reale.'),
            '02-bilingual': ('14 limbi', 'Două limbi,\nun singur telefon'),
            '03-tabletop': ('Mod masă', 'Se citește din\nambele părți'),
            '04-share': ('Întreabă pe oricine', 'Trimite cuiva\no întrebare'),
        },
        'tagline': 'Conversații reale, o carte după alta.',
        'stats': '66 de cărți alese  ·  14 limbi  ·  Gratuit',
        'tag': 'Întrebări mai bune. Conversații reale.',
    },
    'sr': {
        'frames': {
            '01-card': ('66 одабраних карата', 'Боља питања.\nПрави разговори.'),
            '02-bilingual': ('14 језика', 'Два језика,\nједан телефон'),
            '03-tabletop': ('Режим стола', 'Читљиво са\nобе стране'),
            '04-share': ('Питај било кога', 'Пошаљи некоме\nпитање'),
        },
        'tagline': 'Прави разговори, карту по карту.',
        'stats': '66 одабраних карата  ·  14 језика  ·  Бесплатно',
        'tag': 'Боља питања. Прави разговори.',
    },
    'zh': {
        'frames': {
            '01-card': ('66 張精選卡片', '更好的問題\n真正的對話'),
            '02-bilingual': ('14 種語言', '兩種語言\n一支手機'),
            '03-tabletop': ('桌面模式', '面對面\n也能輕鬆讀'),
            '04-share': ('問問任何人', '傳一個問題\n給別人'),
        },
        'tagline': '一次一張卡片，展開真正的對話。',
        'stats': '66 張精選卡片  ·  14 種語言  ·  免費',
        'tag': '更好的問題，真正的對話。',
    },
}
assert sorted(COPY) == LANGS, sorted(COPY)


def question(lang: str, qid: int) -> str:
    """A Pool Question's first paragraph (the Card art leaves off follow-ups like "Why?")."""
    return POOL[str(qid)][lang].split('\n\n')[0]


def is_rtl(text: str) -> bool:
    return next((unicodedata.bidirectional(c) in ('R', 'AL') for c in text if unicodedata.bidirectional(c) in ('L', 'R', 'AL')), False)


SYSTEM = Path('/System/Library/Fonts')
LATIN = [(FONTS / 'golos-text.ttf', 0), (SYSTEM / 'SFNS.ttf', 0)]  # golos-text has no ą ć ę ś ź ż (pl) or ă ș ț (ro)
CANDIDATES: dict[str, list[tuple[Path, int]]] = {
    'he': [(FONTS / 'noto-sans-hebrew.ttf', 0), (SYSTEM / 'Supplemental' / 'Arial Unicode.ttf', 0)],
    'jp': [(FONTS / 'noto-sans-japanese.ttf', 0), (SYSTEM / 'ヒラギノ角ゴシック W3.ttc', 0)],
    'zh': [
        (FONTS / 'noto-sans-chinese.ttf', 0),
        (SYSTEM / 'STHeiti Light.ttc', 0),  # Heiti TC; PingFang's TTC is a format FreeType can't open
    ],
}


def strings(lang: str) -> str:
    c = COPY[lang]
    texts = [s for pair in c['frames'].values() for s in pair] + [c['tagline'], c['stats'], c['tag']]
    texts += [question(lang, q) for q in (Q_KNOW_BETTER, Q_BILINGUAL, Q_TEENAGER)]
    texts.append(question(PAIR_LANGUAGE[lang], Q_BILINGUAL))
    return ''.join(texts) + ''.join(texts).upper()


def missing_glyphs(path: Path, index: int, text: str) -> set[str]:
    font = ImageFont.truetype(str(path), 48, index=index)
    notdef = font.getmask('￿')  # a noncharacter: every font draws it as .notdef
    tofu = (notdef.size, bytes(notdef))
    return {c for c in set(text) if not c.isspace() and (font.getmask(c).size, bytes(font.getmask(c))) == tofu}


@cache
def font_for(lang: str) -> tuple[Path, int]:
    """The first face that draws every string this language renders; raises naming the missing glyphs."""
    text, report = strings(lang), []
    for path, index in CANDIDATES.get(lang, LATIN):
        if not path.exists():
            report.append(f'{path}: not installed')
            continue
        missing = missing_glyphs(path, index, text)
        if not missing:
            return path, index
        report.append(f'{path}: no glyph for {"".join(sorted(missing))}')
    raise SystemExit(f'No font covers every {lang} string:\n  ' + '\n  '.join(report))


def load_font(lang: str, size: int) -> ImageFont.FreeTypeFont:
    path, index = font_for(lang)
    return ImageFont.truetype(str(path), size, index=index)


if __name__ == '__main__':
    for lang in LANGS:
        print(lang, *font_for(lang))
