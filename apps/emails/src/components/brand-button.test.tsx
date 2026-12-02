import {existsSync} from 'node:fs'
import {readdir} from 'node:fs/promises'
import {resolve} from 'node:path'

import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

type Template = ((props: object) => React.ReactNode) & {PreviewProps: object}
const isTemplate = (value: unknown): value is Template =>
  typeof value === 'function' && 'PreviewProps' in value

const templates = resolve(import.meta.dirname, '../templates')
const images = resolve(import.meta.dirname, '../../../website/public/email')

describe('BrandButton', () => {
  it('has a `pnpm email:button` image for every template button, previewing every template', async () => {
    const files = (await readdir(templates)).filter((file) => !file.includes('.test.'))
    const missing: string[] = []
    for (const file of files) {
      const exports: Record<string, unknown> = await import(resolve(templates, file))
      const emails = Object.values(exports).filter(isTemplate)
      if (emails.length === 0) missing.push(`${file}: no template with PreviewProps`)
      for (const Email of emails) {
        const html = await render(<Email {...Email.PreviewProps} />)
        for (const [name] of html.matchAll(/button-[a-z0-9-]+\.png/g)) {
          if (!existsSync(resolve(images, name))) missing.push(`${file}: ${name}`)
        }
      }
    }
    expect(missing).toEqual([])
  })
})
