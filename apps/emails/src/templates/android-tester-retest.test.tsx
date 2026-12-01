import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {AndroidTesterRetestEmail, androidTesterRetestText} from './android-tester-retest'

const props = {
  playUrl: 'https://play.example/listing',
  groupUrl: 'https://groups.example/join',
  optInUrl: 'https://play.example/opt-in',
  signupUrl: 'https://testers.example',
}

describe('Android tester retest', () => {
  it('links every step in the HTML', async () => {
    const html = await render(<AndroidTesterRetestEmail {...props} />)
    for (const url of Object.values(props)) expect(html).toContain(url)
    expect(html).toContain('Stay opted in')
  })

  it('carries the same links and ask in plain text', () => {
    const text = androidTesterRetestText(props)
    for (const url of Object.values(props)) expect(text).toContain(url)
    expect(text).toContain('Stay opted in')
  })
})
