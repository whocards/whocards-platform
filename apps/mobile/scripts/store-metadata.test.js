const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {LOCALES, build} = require('./store-metadata')

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'store-metadata-'))
const put = (file, content) => {
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, content)
}
const read = (file) => fs.readFileSync(file, 'utf8')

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
  expect(fs.readdirSync(path.join(outDir, 'ios/metadata'))).toEqual(['en-US'])
  expect(read(path.join(outDir, 'ios/screenshots/en-US/iphone-6.5-01-card.png'))).toBe('en')
  expect(read(path.join(outDir, 'ios/screenshots/zh-Hant/iphone-duo-01-card.png'))).toBe('zh')
  expect(read(path.join(outDir, 'android/sr/images/phoneScreenshots/01-card.png'))).toBe('sr')
  expect(read(path.join(outDir, 'android/en-US/images/featureGraphic.png'))).toBe('fg')
})

test('fails loudly on a limit, an unknown language or field, and missing screenshots', () => {
  const copyDir = tmp()
  put(path.join(copyDir, 'de/whats_new.txt'), 'ü'.repeat(501))
  put(path.join(copyDir, 'en/promotional_text.txt'), 'x'.repeat(171))
  put(path.join(copyDir, 'xx/whats_new.txt'), 'hi')
  put(path.join(copyDir, 'fr/subtitle.txt'), 'hi')
  expect(() => build({copyDir, assetsDir: tmp(), requireScreenshots: true})).toThrow(
    /de\/whats_new\.txt: 501 characters, over the android limit of 500[\s\S]*en\/promotional_text\.txt: 171 characters, over the ios limit of 170[\s\S]*fr\/subtitle\.txt: unknown field[\s\S]*xx\/: not an app language[\s\S]*no framed screenshots/
  )
})
