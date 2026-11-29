const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {FIELDS, LOCALES, build} = require('./store-metadata')

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'store-metadata-'))
const put = (file, content) => {
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, content)
}
const read = (file) => fs.readFileSync(file, 'utf8')
const listing = (
  dir,
  lang,
  names = Object.keys(FIELDS).filter((n) => !n.startsWith('whats_new'))
) => {
  for (const name of names) put(path.join(dir, lang, name), `${lang} ${name}`)
}

test('maps every app language, the committed copy passes every limit', () => {
  expect(Object.keys(LOCALES).toSorted()).toEqual(
    [
      'da',
      'de',
      'en',
      'es',
      'fr',
      'he',
      'hu',
      'jp',
      'pl',
      'pt',
      'pt-br',
      'ro',
      'sr',
      'zh',
    ].toSorted()
  )
  const assetsDir = tmp()
  expect(build({assetsDir}).texts).toBeGreaterThan(0)
})

test('writes each store layout, with screenshots and the App Store notes override', () => {
  const copyDir = tmp()
  const assetsDir = tmp()
  listing(copyDir, 'en')
  listing(copyDir, 'zh')
  listing(copyDir, 'sr', ['description.txt', 'play_short_description.txt'])
  put(path.join(copyDir, 'en/whats_new.txt'), 'play notes\n')
  put(path.join(copyDir, 'en/whats_new.app_store.txt'), 'app store notes\n')
  put(path.join(copyDir, 'sr/whats_new.txt'), 'нове\n')
  put(path.join(assetsDir, 'framed/iphone-6.5/01-card.png'), 'en')
  put(path.join(assetsDir, 'framed/iphone-duo/zh/01-card.png'), 'zh')
  put(path.join(assetsDir, 'framed/android-phone/sr/01-card.png'), 'sr')
  put(path.join(assetsDir, 'play-store-promo/feature-graphic-1024x500.png'), 'fg')

  const {outDir, screenshots} = build({copyDir, assetsDir, requireScreenshots: true})
  expect(screenshots).toBe(3)
  expect(read(path.join(outDir, 'ios/metadata/en-US/release_notes.txt'))).toBe('app store notes\n')
  expect(read(path.join(outDir, 'android/en-US/changelogs/default.txt'))).toBe('play notes\n')
  expect(read(path.join(outDir, 'android/sr/changelogs/default.txt'))).toBe('нове\n')
  expect(fs.readdirSync(path.join(outDir, 'ios/metadata')).toSorted()).toEqual(['en-US', 'zh-Hant'])
  expect(fs.readdirSync(path.join(outDir, 'ios/metadata/zh-Hant')).toSorted()).toEqual(
    [
      'description.txt',
      'keywords.txt',
      'marketing_url.txt',
      'name.txt',
      'privacy_url.txt',
      'promotional_text.txt',
      'subtitle.txt',
      'support_url.txt',
    ].toSorted()
  )
  expect(read(path.join(outDir, 'android/sr/title.txt'))).toBe('WhoCards\n')
  expect(read(path.join(outDir, 'android/sr/short_description.txt'))).toBe(
    'sr play_short_description.txt\n'
  )
  expect(read(path.join(outDir, 'ios/screenshots/en-US/iphone-6.5-01-card.png'))).toBe('en')
  expect(read(path.join(outDir, 'ios/screenshots/zh-Hant/iphone-duo-01-card.png'))).toBe('zh')
  expect(read(path.join(outDir, 'android/sr/images/phoneScreenshots/01-card.png'))).toBe('sr')
  expect(read(path.join(outDir, 'android/en-US/images/featureGraphic.png'))).toBe('fg')
})

test('fails loudly on a limit, an unknown language or field, and missing screenshots', () => {
  const copyDir = tmp()
  put(path.join(copyDir, 'de/whats_new.txt'), 'ü'.repeat(501))
  listing(copyDir, 'en')
  put(path.join(copyDir, 'en/promotional_text.txt'), 'x'.repeat(171))
  put(path.join(copyDir, 'xx/whats_new.txt'), 'hi')
  put(path.join(copyDir, 'fr/name.txt'), 'hi')
  expect(() => build({copyDir, assetsDir: tmp(), requireScreenshots: true})).toThrow(
    /de\/whats_new\.txt: 501 characters, over the android limit of 500[\s\S]*en\/promotional_text\.txt: 171 characters, over the ios limit of 170[\s\S]*fr\/name\.txt: unknown field[\s\S]*xx\/: not an app language[\s\S]*no framed screenshots/
  )
})

test('a language has every listing file or none; with none it gets Play release notes only', () => {
  const copyDir = tmp()
  const assetsDir = tmp()
  listing(copyDir, 'en')
  put(path.join(copyDir, 'fr/whats_new.txt'), 'nouveau')
  put(path.join(copyDir, 'fr/whats_new.app_store.txt'), 'nouveau')
  put(path.join(assetsDir, 'framed/iphone-6.5/fr/01-card.png'), 'fr')
  put(path.join(assetsDir, 'framed/android-phone/fr/01-card.png'), 'fr')
  const {outDir} = build({copyDir, assetsDir})
  expect(fs.readdirSync(path.join(outDir, 'ios/metadata'))).toEqual(['en-US'])
  expect(fs.existsSync(path.join(outDir, 'ios/screenshots/fr-FR'))).toBe(false)
  expect(fs.readdirSync(path.join(outDir, 'android/fr-FR'))).toEqual(['changelogs'])

  listing(copyDir, 'de', ['description.txt', 'subtitle.txt'])
  listing(copyDir, 'sr', ['description.txt'])
  expect(() => build({copyDir, assetsDir})).toThrow(
    /de\/: incomplete listing, missing keywords\.txt, promotional_text\.txt, play_short_description\.txt[\s\S]*sr\/: incomplete listing, missing play_short_description\.txt \(/
  )
})

test('every checkout shares the main checkout store-assets folder, unless STORE_ASSETS says otherwise', () => {
  const dir = (env, cwd) =>
    execFileSync(path.join(__dirname, 'store-assets-dir.sh'), {
      cwd,
      env: {...process.env, ...env},
      encoding: 'utf8',
    }).trim()
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
    encoding: 'utf8',
  }).trim()
  expect(dir({STORE_ASSETS: ''}, os.tmpdir())).toBe(
    path.join(path.dirname(common), 'apps/mobile/store-assets')
  )
  expect(dir({STORE_ASSETS: '/elsewhere'})).toBe('/elsewhere')
})
