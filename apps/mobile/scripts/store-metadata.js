#!/usr/bin/env node
// Builds fastlane's deliver (App Store) and supply (Google Play) trees from fastlane/copy/<app language>/
// and the framed screenshots in store-assets/, checking every store character limit on the way.
//
//   node scripts/store-metadata.js [--require-screenshots]
//
// Writes store-assets/fastlane/{ios,android}/ (gitignored), wiped first so nothing stale uploads.
const fs = require('node:fs')
const path = require('node:path')

const MOBILE = path.resolve(__dirname, '..')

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
  'promotional_text.txt': {ios: {file: 'promotional_text.txt', limit: 170}},
  'description.txt': {
    ios: {file: 'description.txt', limit: 4000},
    android: {file: 'full_description.txt', limit: 4000},
  },
}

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
  assetsDir = path.join(MOBILE, 'store-assets'),
  outDir = path.join(assetsDir, 'fastlane'),
  requireScreenshots = false,
} = {}) {
  const errors = []
  const files = [] // [dest, source text or {copy: srcPath}]

  for (const lang of fs.readdirSync(copyDir).toSorted()) {
    if (lang.startsWith('.')) continue
    const loc = LOCALES[lang]
    if (!loc) {
      errors.push(`${lang}/: not an app language (${Object.keys(LOCALES).join(', ')})`)
      continue
    }
    const present = fs.readdirSync(path.join(copyDir, lang))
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
        const dir = store === 'ios' ? 'ios/metadata' : 'android'
        files.push([path.join(dir, loc[store], target.file), text])
      }
    }
  }

  for (const [lang, loc] of Object.entries(LOCALES)) {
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
  try {
    const {outDir, texts, screenshots} = build({
      requireScreenshots: process.argv.includes('--require-screenshots'),
    })
    console.log(
      `✓ ${texts} text files and ${screenshots} screenshots, all within limits, in ${outDir}`
    )
  } catch (e) {
    console.error('✗', e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
