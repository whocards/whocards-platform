import {describe, expect, it} from 'vitest'

import {supportLinks} from './support'

describe('supportLinks', () => {
  it('links nothing while no support URL is set', () => {
    expect(supportLinks(undefined)).toEqual([])
  })

  it('links /support once a support URL is set', () => {
    expect(supportLinks('https://example.com/whocards')).toEqual([
      {href: '/support', title: 'Support WhoCards'},
    ])
  })
})
