import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

import {chromium} from '@playwright/test'
import {colors} from '@whocards/tokens'

// pnpm email:hero <name> "<line>" ["<line>"...]: *word* is yellow, _word_ is violet.
const [name, ...lines] = process.argv.slice(2)
if (!name || lines.length === 0) {
  throw new Error('Usage: pnpm email:hero <name> "<line>" ["<line>"...]  (*yellow*, _violet_)')
}

const website = resolve(import.meta.dirname, '../../website')
const out = resolve(website, `public/email/${name}-hero.png`)
const maze = await readFile(resolve(website, 'src/icons/pattern-mobile.svg'), 'utf8')
const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const color = (line: string) =>
  escape(line)
    .replaceAll(/\*([^*]+)\*/g, `<span style="color:${colors.yellow[400]}">$1</span>`)
    .replaceAll(/_([^_]+)_/g, `<span style="color:${colors.primary.dark}">$1</span>`)

const html = `<!doctype html><html><head><style>
@font-face{font-family:aptly;src:url(file://${website}/public/fonts/aptly_medium.woff2)}
body{margin:0}
.hero{position:relative;width:600px;height:300px;overflow:hidden;background:${colors.dark}}
.maze{position:absolute;top:-60px;left:-20px;width:640px;opacity:.6}
.maze svg{width:100%;height:auto}
h1{position:absolute;left:40px;right:40px;bottom:44px;margin:0;font:68px/66px aptly;color:${colors.white}}
</style></head><body><div class="hero"><div class="maze">${maze}</div><h1>${lines
  .map(color)
  .join('<br>')}</h1></div></body></html>`

// A file URL, not setContent, so Chrome may load the local font.
const pagePath = resolve(import.meta.dirname, '../dist/hero.html')
await mkdir(resolve(pagePath, '..'), {recursive: true})
await writeFile(pagePath, html)
const browser = await chromium.launch({channel: 'chrome'})
const page = await browser.newPage({deviceScaleFactor: 2})
await page.goto(`file://${pagePath}`)
await page.evaluate(() => document.fonts.ready)
const top = await page.locator('h1').evaluate((h1) => h1.getBoundingClientRect().top)
if (top < 24) throw new Error('Headline is too long for the hero: use fewer words or lines.')
await page.locator('.hero').screenshot({path: out})
await browser.close()
console.log(`Wrote ${out}`)
