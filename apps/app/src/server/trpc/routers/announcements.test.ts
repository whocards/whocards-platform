import {describe, expect, it, vi} from 'vitest'

vi.mock('../../db', () => ({db: {}}))

const {announcementInput} = await import('./announcements')

const base = {
  title: 'WhoCards 1.1',
  description: 'New and improved.',
  ctaLabel: 'Get the app',
  url: '/app',
  utmCampaign: '',
  trackEvents: true,
  startsAt: new Date('2026-12-01T09:00:00Z'),
}

describe('announcementInput', () => {
  it('ends two weeks after the start by default', () => {
    expect(announcementInput.parse(base).endsAt).toEqual(new Date('2026-12-15T09:00:00Z'))
  })

  it('refuses an end before the start', () => {
    expect(() =>
      announcementInput.parse({...base, endsAt: new Date('2026-11-30T09:00:00Z')})
    ).toThrow('after the start')
  })

  it('stores an empty UTM campaign as none and refuses spaces', () => {
    expect(announcementInput.parse(base).utmCampaign).toBeNull()
    expect(() => announcementInput.parse({...base, utmCampaign: 'app 1.1'})).toThrow('UTM campaign')
  })

  it.each(['/app', 'https://apps.apple.com/app/id1'])('accepts %s', (url) => {
    expect(announcementInput.parse({...base, url}).url).toBe(url)
  })

  it('stores an https link in the form the banner accepts', () => {
    expect(announcementInput.parse({...base, url: 'HTTPS://Example.com/x'}).url).toBe(
      'https://example.com/x'
    )
  })

  it.each([
    'javascript:alert(1)',
    '//evil.example',
    'http://whocards.cc',
    'app',
    'https://?',
    '/\\[',
    '/\\evil.example',
    '//whocards.cc/app',
  ])('refuses %s', (url) => {
    expect(() => announcementInput.parse({...base, url})).toThrow('Use a site path')
  })
})
