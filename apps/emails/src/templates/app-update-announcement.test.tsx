import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {
  APP_UPDATE_APP_URL,
  AppUpdateAnnouncementEmail,
  appUpdateAnnouncementPreview,
  appUpdateAnnouncementSubject,
  appUpdateAnnouncementText,
} from './app-update-announcement'

const appUrl = 'https://example.com/app'
const appStoreUrl = 'https://example.com/app-store'
const playStoreUrl = 'https://example.com/play-store'

describe('AppUpdateAnnouncementEmail', () => {
  it('renders the primary CTA, store links, hero, and 1.1.2 copy', async () => {
    const html = await render(
      <AppUpdateAnnouncementEmail
        appStoreUrl={appStoreUrl}
        appUrl={appUrl}
        playStoreUrl={playStoreUrl}
      />
    )
    expect(html).toContain(appUrl)
    expect(html).toContain(appStoreUrl)
    expect(html).toContain(playStoreUrl)
    expect(html).toContain('app-update-hero.png')
    expect(html).toContain('Left or right for the next Card?')
    expect(html).toContain('WhoCards 1.1.2')
    expect(html).toContain('Hebrew now reads right to left')
  })

  it('uses the 1.1.2 newsletter UTM links by default', async () => {
    const html = await render(<AppUpdateAnnouncementEmail />)
    expect(html).toContain(APP_UPDATE_APP_URL.replaceAll('&', '&amp;'))
    expect(html).toContain('utm_campaign=app-1-1-2')
  })

  it('provides a complete plain-text fallback', () => {
    const text = appUpdateAnnouncementText({appUrl, appStoreUrl, playStoreUrl})
    expect(text).toContain(appUrl)
    expect(text).toContain(appStoreUrl)
    expect(text).toContain(playStoreUrl)
    expect(text).toContain('Left or right for the next Card?')
    expect(text).toContain('WhoCards 1.1.2')
    expect(text).toContain('Hebrew now reads right to left')
  })

  it('keeps the preview line short enough for inbox clients', () => {
    expect(appUpdateAnnouncementSubject.length).toBeGreaterThan(0)
    expect(appUpdateAnnouncementPreview.length).toBeLessThanOrEqual(90)
  })
})
