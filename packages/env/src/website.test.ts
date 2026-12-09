import {describe, expect, it} from 'vitest'

import {createWebsiteEnv} from './website'

const required = {
  DB_URL: 'postgres://localhost/whocards',
  RESEND_API_KEY: 're_test',
  RESEND_SEGMENT_NEWSLETTER_ID: 'seg',
  RESEND_SEGMENT_APP_WAITLIST_ID: 'seg',
  RESEND_WEBHOOK_SECRET: 'whsec_test',
  CONTACTS_SHEET_URL: 'https://example.com/sheet',
  TURNSTILE_SECRET_KEY: 'secret',
  PUBLIC_TURNSTILE_SITE_KEY: 'site',
}

describe('PUBLIC_SUPPORT_URL', () => {
  it('is undefined when unset or empty', () => {
    expect(createWebsiteEnv(required).PUBLIC_SUPPORT_URL).toBeUndefined()
    expect(
      createWebsiteEnv({...required, PUBLIC_SUPPORT_URL: ''}).PUBLIC_SUPPORT_URL
    ).toBeUndefined()
  })

  it('takes an https URL', () => {
    const url = 'https://example.com/whocards'
    expect(createWebsiteEnv({...required, PUBLIC_SUPPORT_URL: url}).PUBLIC_SUPPORT_URL).toBe(url)
  })

  it.each(['http://example.com/whocards', 'example.com', 'javascript:alert(1)'])(
    'refuses %s',
    (url) => {
      expect(() => createWebsiteEnv({...required, PUBLIC_SUPPORT_URL: url})).toThrow(
        'Invalid environment variables'
      )
    }
  )
})
