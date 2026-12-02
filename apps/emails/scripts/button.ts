import {resolve} from 'node:path'

import {chromium} from '@playwright/test'
import {colors} from '@whocards/tokens'

import {emailBrand} from '../src/brand'

const labels = process.argv.slice(2)
if (labels.length === 0) throw new Error('Usage: pnpm email:button "<label>" ["<label>"]')

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const browser = await chromium.launch({channel: 'chrome'})
const page = await browser.newPage({deviceScaleFactor: 2})
for (const label of labels) {
  const out = resolve(
    import.meta.dirname,
    '../../website/public/email',
    emailBrand.buttonFile(label)
  )
  await page.setContent(`<body style="margin:0"><a id="button" style="display:inline-block;
    background:${colors.yellow[400]};border-radius:999px;color:${colors.darker};
    font:700 18px/24px ${emailBrand.fonts.sans};padding:15px 28px;white-space:nowrap">${escape(label)}</a></body>`)
  await page.locator('#button').screenshot({omitBackground: true, path: out})
  console.log(`Wrote ${out}`)
}
await browser.close()
