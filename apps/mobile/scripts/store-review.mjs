#!/usr/bin/env node
// Writes <store-assets>/review.html: every store screenshot on one page, to pick the ones to retake.
// Usage: pnpm -F mobile screenshots:review
import {execFileSync} from 'node:child_process'
import {
  existsSync,
  openSync,
  readSync,
  closeSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ASSETS = execFileSync(path.join(HERE, 'store-assets-dir.sh'), {encoding: 'utf8'}).trim()

// key: the device in scripts/devices.mjs that `pnpm -F mobile screenshots` takes for this folder.
const DEVICES = [
  {key: 'plus', folder: 'iphone-6.5', title: 'iPhone 6.5"'},
  {key: 'iduo', folder: 'iphone-duo', title: 'iPhone Duo (01, 04 folded; 02, 03 open)'},
  {key: 'pixel', folder: 'android-phone', title: 'Android phone'},
]
const PROMOS = ['app-store-promo', 'play-store-promo']
const STALE_MS = 6 * 60 * 60 * 1000

const dirs = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((n) => statSync(path.join(dir, n)).isDirectory()) : []
const pngs = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((n) => n.endsWith('.png'))
        .toSorted()
    : []

function pngSize(file) {
  const header = Buffer.alloc(24)
  const fd = openSync(file, 'r')
  readSync(fd, header, 0, 24, 0)
  closeSync(fd)
  return `${header.readUInt32BE(16)}×${header.readUInt32BE(20)}`
}

function shot(rel) {
  const file = path.join(ASSETS, rel)
  return {rel, size: pngSize(file), at: statSync(file).mtimeMs}
}

const attr = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;')

const when = (ms) =>
  new Date(ms).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

function tile(device, lang, name) {
  const raw = shot(path.join(device.folder, lang, name))
  const framedRel = path.join('framed', device.folder, lang, name)
  const framed = existsSync(path.join(ASSETS, framedRel)) ? shot(framedRel) : null
  const frame = name.replace('.png', '')
  return {
    raw,
    framed,
    html: (at) => `
    <figure data-device="${device.key}:${device.folder}" data-lang="${lang}" data-frame="${frame}" class="${raw.at < at - STALE_MS ? 'stale' : ''}">
      <img loading="lazy" data-raw="${raw.rel}" data-framed="${framed?.rel ?? ''}" alt="${attr(`${device.title}, ${lang}, ${frame}`)}">
      <figcaption><b>${lang}</b> ${frame}<br>${raw.size}${framed ? ` · framed ${framed.size}` : ' · not framed'}<br>${when(raw.at)}${framed && framed.at < raw.at ? ' · <em>framed copy is older</em>' : ''}</figcaption>
    </figure>`,
  }
}

const sections = DEVICES.map((device) => {
  const langs = dirs(path.join(ASSETS, device.folder)).toSorted()
  const tiles = langs.flatMap((lang) =>
    pngs(path.join(ASSETS, device.folder, lang)).map((name) => tile(device, lang, name))
  )
  const newest = Math.max(0, ...tiles.map((t) => t.raw.at))
  return `<h2>${device.title} <small>${device.folder} · ${langs.length} languages · ${tiles.length} shots</small></h2>
  <div class="grid">${tiles.map((t) => t.html(newest)).join('')}</div>`
})

const promos = PROMOS.map((folder) => {
  const root = path.join(ASSETS, folder)
  const files = [
    ...pngs(root),
    ...dirs(root)
      .toSorted()
      .flatMap((lang) => pngs(path.join(root, lang)).map((n) => path.join(lang, n))),
  ]
  const tiles = files.map((f) => {
    const s = shot(path.join(folder, f))
    return `<figure class="promo"><img loading="lazy" src="${s.rel}" alt="${attr(f)}"><figcaption><b>${f}</b><br>${s.size}<br>${when(s.at)}</figcaption></figure>`
  })
  return `<h2>${folder} <small>${files.length} images · made by store-promo.py, not retaken here</small></h2><div class="grid wide">${tiles.join('')}</div>`
})

const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Store screenshots</title>
<style>
  :root { color-scheme: light dark; --bg: #f4f1ea; --fg: #1c1a17; --dim: #6b655c; --card: #fff; --pick: #c2410c; }
  @media (prefers-color-scheme: dark) { :root { --bg: #14110e; --fg: #f1ece3; --dim: #a39c90; --card: #201c18; --pick: #fb923c; } }
  body { margin: 0; padding: 0 16px 96px; background: var(--bg); color: var(--fg); font: 14px/1.4 system-ui, sans-serif; }
  h1 { margin: 20px 0 4px; } h2 { margin: 32px 0 12px; } small { color: var(--dim); font-weight: 400; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .grid.wide { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
  @media (min-width: 1100px) { .grid { grid-template-columns: repeat(8, minmax(0, 1fr)); } }
  figure { margin: 0; padding: 6px; background: var(--card); border-radius: 10px; outline: 3px solid transparent; cursor: pointer; }
  figure.promo { cursor: default; }
  figure.picked { outline-color: var(--pick); }
  figure.stale figcaption { color: var(--pick); }
  img { display: block; width: 100%; border-radius: 6px; }
  figcaption { margin-top: 6px; font-size: 12px; color: var(--dim); } figcaption b { color: var(--fg); }
  .bar { position: fixed; inset: auto 0 0 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 16px; background: var(--card); border-top: 1px solid var(--dim); }
  button { font: inherit; padding: 8px 14px; border-radius: 8px; border: 1px solid var(--dim); background: var(--bg); color: var(--fg); cursor: pointer; }
  #count { margin-right: auto; }
</style>
<h1>Store screenshots</h1>
<p><small>Made ${when(Date.now())} from ${ASSETS}. Click a shot to mark it for a retake. Orange text: older than the rest of its device.</small></p>
${sections.join('\n')}
${promos.join('\n')}
<div class="bar">
  <span id="count">Nothing picked</span>
  <button id="view">Show raw captures</button>
  <button id="clear">Clear</button>
  <button id="list">Copy list</button>
  <button id="commands">Copy retake commands</button>
</div>
<script>
  const shots = [...document.querySelectorAll('figure[data-device]')]
  let raw = false
  const show = () => shots.forEach(f => { const i = f.querySelector('img'); i.src = (!raw && i.dataset.framed) || i.dataset.raw })
  const picked = () => shots.filter(f => f.classList.contains('picked'))
  const count = () => { document.getElementById('count').textContent = picked().length ? picked().length + ' picked' : 'Nothing picked' }
  const copy = (id, text) => navigator.clipboard.writeText(text).then(() => {
    const b = document.getElementById(id), was = b.textContent
    b.textContent = text ? 'Copied' : 'Nothing picked'
    setTimeout(() => (b.textContent = was), 1200)
  })
  shots.forEach(f => f.addEventListener('click', () => { f.classList.toggle('picked'); count() }))
  document.getElementById('view').onclick = e => { raw = !raw; e.target.textContent = raw ? 'Show framed' : 'Show raw captures'; show() }
  document.getElementById('clear').onclick = () => { picked().forEach(f => f.classList.remove('picked')); count() }
  document.getElementById('list').onclick = () =>
    copy('list', picked().map(f => [f.dataset.device.split(':')[1], f.dataset.lang, f.dataset.frame].join(' ')).join('\\n'))
  // A retake re-shoots a language's whole set on that device, so commands group by device.
  document.getElementById('commands').onclick = () => {
    const langs = {}
    picked().forEach(f => (langs[f.dataset.device] ??= new Set()).add(f.dataset.lang))
    copy('commands', Object.entries(langs).map(([d, l]) => 'DEVICES="' + d + '" STORE_LANG="' + [...l].join(' ') + '" pnpm -F mobile screenshots').join('\\n'))
  }
  show()
</script>
</html>
`

const out = path.join(ASSETS, 'review.html')
writeFileSync(out, html)
console.log(out)
if (process.platform === 'darwin' && !process.env.CI) execFileSync('open', [out])
