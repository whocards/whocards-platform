import {describe, expect, it} from 'vitest'

import {cronAuthError} from './cron-auth'

const secret = 'a'.repeat(16)
const request = (token?: string) =>
  new Request('https://whocards.cc/api/x', {
    method: 'POST',
    headers: token === undefined ? {} : {authorization: `Bearer ${token}`},
  })

describe('cronAuthError', () => {
  it('answers 503 when the secret is unset or shorter than 16 characters', () => {
    expect(cronAuthError(request(secret), undefined)?.status).toBe(503)
    expect(cronAuthError(request('short'), 'short')?.status).toBe(503)
  })

  it('answers 401 for a missing or wrong token', () => {
    expect(cronAuthError(request(), secret)?.status).toBe(401)
    expect(cronAuthError(request('b'.repeat(16)), secret)?.status).toBe(401)
    expect(cronAuthError(request(`${secret}x`), secret)?.status).toBe(401)
  })

  it('lets the right token through', () => {
    expect(cronAuthError(request(secret), secret)).toBeNull()
  })
})
