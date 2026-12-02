import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'

import {chromium} from '@playwright/test'
import {colors} from '@whocards/tokens'

const usage = `Usage:
  pnpm email:hero <name> --card "<Question>"   a WhoCard on a deck
  pnpm email:hero <name> "<line>" ["<line>"]   a headline; *word* is yellow, _word_ is violet`

const [name, ...rest] = process.argv.slice(2)
const isCard = rest[0] === '--card'
const card = isCard ? rest[1] : undefined
const lines = isCard ? [] : rest
if (!name || (isCard ? !card : lines.length === 0)) throw new Error(usage)

const website = resolve(import.meta.dirname, '../../website')
const out = resolve(website, `public/email/${name}-hero.png`)
const svg = (icon: string) => readFile(resolve(website, `src/icons/${icon}.svg`), 'utf8')
const font = (file: string) => `url(file://${website}/public/fonts/${file}.woff2)`
const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const color = (line: string) =>
  escape(line)
    .replaceAll(/\*([^*]+)\*/g, `<span style="color:${colors.yellow[400]}">$1</span>`)
    .replaceAll(/_([^_]+)_/g, `<span style="color:${colors.primary.dark}">$1</span>`)

// Mirrors the website's WhoCard: gradient edge, card pattern, violet ? in the corner.
const cardHero = async (question: string) => `
<div class="hero" style="height:360px">
  <div class="deck" style="transform:translate(-50%,-50%) rotate(4deg)"></div>
  <div class="deck" style="transform:translate(-50%,-50%) rotate(-1deg)"></div>
  <div class="card"><div class="face">
    <div class="pattern">${await svg('pattern-card')}</div>
    <p>${escape(question)}</p><b>?</b>
  </div></div>
</div>`

const headlineHero = async () => `
<div class="hero" style="height:300px;background:${colors.dark}">
  <div class="maze" style="opacity:.6">${await svg('pattern-mobile')}</div>
  <h1>${lines.map(color).join('<br>')}</h1>
</div>`

const html = `<!doctype html><html><head><style>
@font-face{font-family:aptly;src:${font('aptly_medium')}}
@font-face{font-family:golos;src:${font('golos_text')}}
body{margin:0}
.hero{position:relative;width:600px;overflow:hidden}
.maze{position:absolute;top:-60px;left:-20px;width:640px}
.maze svg,.pattern svg{width:100%;height:auto;display:block}
h1{position:absolute;left:40px;right:40px;bottom:44px;margin:0;font:68px/66px aptly;color:${colors.white}}
.deck,.card{position:absolute;left:50%;top:50%;width:244px;height:318px;border-radius:18px}
.deck{background:${colors.darkest};border:1px solid ${colors.gray.light}}
.card{transform:translate(-50%,-50%) rotate(-6deg);padding:1px;
  background:linear-gradient(135deg,${colors.gray.light},${colors.dark} 70%);
  box-shadow:0 18px 40px rgba(0,0,0,.45)}
.face{position:relative;height:100%;border-radius:17px;background:${colors.dark};overflow:hidden}
.pattern{position:absolute;top:-16px;right:0;width:100%}
.face p{position:relative;margin:0;padding:26px 24px;font:700 29px/35px golos;color:${colors.white}}
.face b{position:absolute;right:22px;bottom:14px;font:56px aptly;color:${colors.primary.dark}}
</style></head><body>${card === undefined ? await headlineHero() : await cardHero(card)}</body></html>`

// A file URL, not setContent, so Chrome may load the local fonts.
const temp = await mkdtemp(resolve(tmpdir(), 'email-hero-'))
const pagePath = resolve(temp, 'hero.html')
await writeFile(pagePath, html)
const browser = await chromium.launch({channel: 'chrome'})
const page = await browser.newPage({deviceScaleFactor: 2})
await page.goto(`file://${pagePath}`)
await page.evaluate(() => document.fonts.ready)
const fits = await page.evaluate(() => {
  const text = document.querySelector('h1, .face p')
  const box = text?.parentElement
  if (!text || !box) return false
  const t = text.getBoundingClientRect()
  const b = box.getBoundingClientRect()
  if (text.scrollWidth > text.clientWidth || t.right > b.right) return false
  return text.tagName === 'H1' ? t.top >= b.top + 24 : text.scrollHeight <= b.height - 70
})
if (!fits) throw new Error('The text is too long for the hero: use fewer words.')
// Transparent around the Card so the email canvas glow shows through.
await page.locator('.hero').screenshot({omitBackground: true, path: out})
await browser.close()
await rm(temp, {recursive: true})
console.log(`Wrote ${out}`)
