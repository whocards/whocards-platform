import {buildAppStoreUrl, buildPlayStoreUrl} from '@whocards/app-store'

import {
  EmailAction,
  EmailAside,
  EmailAsideText,
  EmailLink,
  EmailParagraph,
  EmailShell,
  EmailSignoff,
} from '../components'

export const APP_UPDATE_APP_URL =
  'https://whocards.cc/app?utm_source=newsletter&utm_medium=email&utm_campaign=app-1-1-2'

const storeUtm = {
  source: 'newsletter',
  medium: 'email',
  campaign: 'app-1-1-2',
} as const

const defaultAppStoreUrl = buildAppStoreUrl(storeUtm)
const defaultPlayStoreUrl = buildPlayStoreUrl(storeUtm)

export type AppUpdateAnnouncementProps = Readonly<{
  /** Primary /app CTA URL (with UTM). Defaults to the 1.1.2 newsletter link. */
  appUrl?: string
  /** Direct iOS App Store URL (with UTM). Built from `@whocards/app-store` by default. */
  appStoreUrl?: string
  /** Direct Google Play URL (with UTM). Built from `@whocards/app-store` by default. */
  playStoreUrl?: string
}>

export const appUpdateAnnouncementSubject = 'WhoCards 1.1.2: swipe the way that feels right'
export const appUpdateAnnouncementPreview =
  'Pick your swipe direction, flip Cards with your finger, and read Hebrew right to left.'
const heading = 'Left or right for the next Card?'

const intro = [
  'WhoCards 1.1.2 is out today with a few changes you’ll feel as soon as you draw a Card. You can now choose which way you swipe for the next Card in Settings, under Gameplay, and Flip now follows your finger instead of always turning one way.',
  'If you play in more than one language, there is good news here too. Hebrew now reads right to left everywhere in the app, swipes and toolbar included, and Romanian, Polish, and Hungarian letters now show in the WhoCards font.',
]
const action = 'Get WhoCards 1.1.2'
const outro =
  'We also tucked in a few small Android fixes along the way. If anything feels off, or you have a Question you want to see in a Deck, just hit reply or use Send feedback in Settings.'
const closing = 'See you past the small talk,'

export function AppUpdateAnnouncementEmail({
  appUrl = APP_UPDATE_APP_URL,
  appStoreUrl = defaultAppStoreUrl,
  playStoreUrl = defaultPlayStoreUrl,
}: AppUpdateAnnouncementProps = {}) {
  return (
    <EmailShell
      hero={{file: 'app-update-hero.png', alt: heading, height: 360}}
      preview={appUpdateAnnouncementPreview}
    >
      {intro.map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={appUrl}>{action}</EmailAction>
      <EmailParagraph>{outro}</EmailParagraph>
      <EmailSignoff closing={closing} name="Avi" />
      <EmailAside title="Go straight to your store">
        <EmailAsideText>
          You can also open WhoCards on the <EmailLink href={appStoreUrl}>App Store</EmailLink> or{' '}
          <EmailLink href={playStoreUrl}>Google Play</EmailLink>.
        </EmailAsideText>
      </EmailAside>
    </EmailShell>
  )
}

export function appUpdateAnnouncementText({
  appUrl = APP_UPDATE_APP_URL,
  appStoreUrl = defaultAppStoreUrl,
  playStoreUrl = defaultPlayStoreUrl,
}: AppUpdateAnnouncementProps = {}) {
  return `${heading}

${intro.join('\n\n')}

${action}: ${appUrl}

${outro}

${closing}
Avi

---
Go straight to your store
App Store: ${appStoreUrl}
Google Play: ${playStoreUrl}

WhoCards helps people move past "What do you do?" toward "Who are you?"
https://whocards.cc`
}

AppUpdateAnnouncementEmail.PreviewProps = {
  appUrl: APP_UPDATE_APP_URL,
  appStoreUrl: defaultAppStoreUrl,
  playStoreUrl: defaultPlayStoreUrl,
} satisfies AppUpdateAnnouncementProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default AppUpdateAnnouncementEmail
