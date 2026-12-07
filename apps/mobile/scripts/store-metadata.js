#!/usr/bin/env node
// Builds fastlane's deliver (App Store) and supply (Google Play) trees from fastlane/copy/<app language>/
// and the framed screenshots in the shared store-assets folder, checking every store character limit on the way.
//
//   node scripts/store-metadata.js [--require-screenshots | --check]
//
// Writes <store-assets>/fastlane/{ios,android}/, wiped first so nothing stale uploads. --check (pre-commit)
// checks the copy only and writes nothing.
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const MOBILE = path.resolve(__dirname, '..')
const storeAssetsDir = () =>
  execFileSync(path.join(__dirname, 'store-assets-dir.sh'), {encoding: 'utf8'}).trim()

// App language -> store locale. null: the store has no such locale.
const LOCALES = {
  da: {ios: 'da', android: 'da-DK'},
  de: {ios: 'de-DE', android: 'de-DE'},
  en: {ios: 'en-US', android: 'en-US'},
  es: {ios: 'es-ES', android: 'es-ES'},
  fr: {ios: 'fr-FR', android: 'fr-FR'},
  he: {ios: 'he', android: 'iw-IL'},
  hu: {ios: 'hu', android: 'hu-HU'},
  jp: {ios: 'ja', android: 'ja-JP'},
  pl: {ios: 'pl', android: 'pl-PL'},
  pt: {ios: 'pt-PT', android: 'pt-PT'},
  'pt-br': {ios: 'pt-BR', android: 'pt-BR'},
  ro: {ios: 'ro', android: 'ro'},
  sr: {ios: null, android: 'sr'},
  // The app's zh catalog is Traditional Chinese, so it goes to the Traditional locales, not zh-Hans.
  zh: {ios: 'zh-Hant', android: 'zh-TW'},
}

// Copy file -> where it lands in each store, with that field's limit. App Store has no 500 cap on notes.
const FIELDS = {
  'whats_new.txt': {
    ios: {file: 'release_notes.txt', limit: 4000},
    android: {file: 'changelogs/default.txt', limit: 500},
  },
  'whats_new.app_store.txt': {ios: {file: 'release_notes.txt', limit: 4000}},
  'subtitle.txt': {ios: {file: 'subtitle.txt', limit: 30}},
  'keywords.txt': {ios: {file: 'keywords.txt', limit: 100}},
  'promotional_text.txt': {ios: {file: 'promotional_text.txt', limit: 170}},
  'description.txt': {
    ios: {file: 'description.txt', limit: 4000},
    android: {file: 'full_description.txt', limit: 4000},
  },
  'play_short_description.txt': {android: {file: 'short_description.txt', limit: 80}},
}
const NOTES = new Set(['whats_new.txt', 'whats_new.app_store.txt'])

// The same in every language, so not in copy/.
const CONSTANTS = {
  ios: {
    'name.txt': 'WhoCards',
    'support_url.txt': 'https://whocards.cc/contact',
    'marketing_url.txt': 'https://whocards.cc',
    'privacy_url.txt': 'https://whocards.cc/legal/pp',
  },
  android: {'title.txt': 'WhoCards'},
}
const DIRS = {ios: 'ios/metadata', android: 'android'}

// The listing files a language needs on the stores it has: all of them, or none for release notes on Play only.
const listingFiles = (loc) =>
  Object.keys(FIELDS).filter(
    (name) => !NOTES.has(name) && ['ios', 'android'].some((s) => loc[s] && FIELDS[name][s])
  )

const IOS_DEVICES = ['iphone-6.5', 'iphone-duo']
const ANDROID_DEVICE = 'android-phone'

const pngs = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.png'))
        .toSorted()
    : []

// English captures sit at the device folder's root, or in en/ when STORE_LANG named en.
function shotsDir(root, lang) {
  const sub = path.join(root, lang)
  return lang === 'en' && pngs(sub).length === 0 ? root : sub
}

function build({
  copyDir = path.join(MOBILE, 'fastlane/copy'),
  assetsDir = storeAssetsDir(),
  outDir = path.join(assetsDir, 'fastlane'),
  requireScreenshots = false,
} = {}) {
  const errors = []
  const files = [] // [dest, source text or {copy: srcPath}]
  const listed = new Set() // languages with a full listing; the rest get Play release notes only

  for (const lang of fs.readdirSync(copyDir).toSorted()) {
    if (lang.startsWith('.')) continue
    const loc = LOCALES[lang]
    if (!loc) {
      errors.push(`${lang}/: not an app language (${Object.keys(LOCALES).join(', ')})`)
      continue
    }
    const present = fs.readdirSync(path.join(copyDir, lang))
    const needed = listingFiles(loc)
    const missing = needed.filter((name) => !present.includes(name))
    if (missing.length === 0) listed.add(lang)
    else if (missing.length < needed.length)
      errors.push(
        `${lang}/: incomplete listing, missing ${missing.join(', ')} (a language has every listing file or none)`
      )
    for (const name of present) {
      const field = FIELDS[name]
      if (!field) {
        errors.push(`${lang}/${name}: unknown field (${Object.keys(FIELDS).join(', ')})`)
        continue
      }
      const text = fs.readFileSync(path.join(copyDir, lang, name), 'utf8').trim()
      for (const store of ['ios', 'android']) {
        const target = field[store]
        if (!target || !loc[store]) continue
        if (store === 'ios' && !listed.has(lang)) continue
        if (
          name === 'whats_new.txt' &&
          store === 'ios' &&
          present.includes('whats_new.app_store.txt')
        )
          continue
        const length = text.length // UTF-16 units: never under the stores' own count
        if (!length) errors.push(`${lang}/${name}: empty`)
        if (length > target.limit)
          errors.push(
            `${lang}/${name}: ${length} characters, over the ${store} limit of ${target.limit}`
          )
        files.push([path.join(DIRS[store], loc[store], target.file), text])
      }
    }
  }

  for (const lang of listed) {
    const loc = LOCALES[lang]
    for (const store of ['ios', 'android'])
      if (loc[store])
        for (const [file, text] of Object.entries(CONSTANTS[store]))
          files.push([path.join(DIRS[store], loc[store], file), text])
    for (const device of IOS_DEVICES) {
      if (!loc.ios) continue
      const dir = shotsDir(path.join(assetsDir, 'framed', device), lang)
      for (const png of pngs(dir))
        files.push([
          path.join('ios/screenshots', loc.ios, `${device}-${png}`),
          {copy: path.join(dir, png)},
        ])
    }
    const dir = shotsDir(path.join(assetsDir, 'framed', ANDROID_DEVICE), lang)
    for (const png of pngs(dir))
      files.push([
        path.join('android', loc.android, 'images/phoneScreenshots', png),
        {copy: path.join(dir, png)},
      ])
    const promo = path.join(
      assetsDir,
      'play-store-promo',
      lang === 'en' ? '' : lang,
      'feature-graphic-1024x500.png'
    )
    if (fs.existsSync(promo))
      files.push([path.join('android', loc.android, 'images/featureGraphic.png'), {copy: promo}])
  }
  const screenshots = files.filter(([dest]) => dest.includes('creenshots')).length
  if (requireScreenshots && screenshots === 0)
    errors.push(
      `no framed screenshots under ${path.join(assetsDir, 'framed')}/{${[...IOS_DEVICES, ANDROID_DEVICE].join(',')}}: capture and frame them first`
    )

  if (errors.length) throw new Error(`store metadata check failed:\n  ${errors.join('\n  ')}`)

  fs.rmSync(outDir, {recursive: true, force: true})
  for (const [dest, content] of files) {
    const abs = path.join(outDir, dest)
    fs.mkdirSync(path.dirname(abs), {recursive: true})
    if (typeof content === 'string') fs.writeFileSync(abs, content + '\n')
    else fs.copyFileSync(content.copy, abs)
  }
  return {outDir, texts: files.filter(([, c]) => typeof c === 'string').length, screenshots}
}

module.exports = {LOCALES, FIELDS, build}

if (require.main === module) {
  const check = process.argv.includes('--check')
  const assetsDir = check ? fs.mkdtempSync(path.join(os.tmpdir(), 'store-check-')) : undefined
  try {
    const {outDir, texts, screenshots} = build({
      assetsDir,
      requireScreenshots: process.argv.includes('--require-screenshots'),
    })
    console.log(
      check
        ? `✓ ${texts} store text files within limits`
        : `✓ ${texts} text files and ${screenshots} screenshots, all within limits, in ${outDir}`
    )
  } catch (e) {
    console.error('✗', e instanceof Error ? e.message : e)
    process.exit(1)
  } finally {
    if (check) fs.rmSync(assetsDir, {recursive: true, force: true})
  }
}
