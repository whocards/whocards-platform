import {
  EmailAction,
  EmailAside,
  EmailAsideText,
  EmailLink,
  EmailParagraph,
  EmailShell,
  EmailSignoff,
} from '../components'

export type AndroidTesterRetestProps = Readonly<{
  playUrl: string
  groupUrl: string
  optInUrl: string
  signupUrl: string
}>

export const androidTesterRetestSubject = 'A tiny favor for WhoCards on Android'
export const androidTesterRetestPreview =
  'Google wants 14 days of real testers opening WhoCards. The clock starts again now.'
const heading = 'Could you draw a few Cards for me?'

const intro = [
  'I know WhoCards is about putting the phone down, but Google only lets it out to everyone on Android after 14 days of real testers using it. The first round was too quiet, so I’m back at day one.',
  'Could you update WhoCards in Google Play, open it a few times over the next two weeks, and stay opted in? Leaving, even for a day, restarts the clock.',
]
const more =
  'I added Tabletop mode: lay the phone flat between two people and both can read the Card. Daily question in Settings gives you one Question a day, so you don’t have to remember.'
const action = 'Update on Google Play'
const outro = 'Stuck, or found a Question you loved? Just reply. It comes straight to me.'
const closing = 'See you past the small talk,'
const fewerEmails = [
  'Want fewer emails? Set your delivery to “No email” in',
  'Please don’t leave the group: that removes you from the test.',
] as const

export function AndroidTesterRetestEmail({
  playUrl,
  groupUrl,
  optInUrl,
  signupUrl,
}: AndroidTesterRetestProps) {
  return (
    <EmailShell
      hero={{file: 'android-tester-retest-hero.png', alt: heading, height: 360}}
      preview={androidTesterRetestPreview}
    >
      {intro.map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={playUrl}>{action}</EmailAction>
      <EmailParagraph>{more}</EmailParagraph>
      <EmailParagraph>{outro}</EmailParagraph>
      <EmailSignoff closing={closing} name="Avi" />
      <EmailAside title="Not installed yet?">
        <EmailAsideText>
          1. <EmailLink href={groupUrl}>Join the tester Google Group</EmailLink> with your phone’s
          Google account.
        </EmailAsideText>
        <EmailAsideText>
          2. <EmailLink href={optInUrl}>Open the Play test link</EmailLink> and tap “Become a
          tester”.
        </EmailAsideText>
        <EmailAsideText>3. Install WhoCards from Google Play.</EmailAsideText>
        <EmailAsideText>
          All the steps are also on <EmailLink href={signupUrl}>the tester page</EmailLink>.
        </EmailAsideText>
      </EmailAside>
      <EmailAside>
        <EmailAsideText>
          {fewerEmails[0]} <EmailLink href={groupUrl}>the group’s settings</EmailLink>.{' '}
          {fewerEmails[1]}
        </EmailAsideText>
      </EmailAside>
    </EmailShell>
  )
}

export function androidTesterRetestText({
  playUrl,
  groupUrl,
  optInUrl,
  signupUrl,
}: AndroidTesterRetestProps) {
  return `${heading}

${intro.join('\n\n')}

${action}: ${playUrl}

${more}

${outro}

${closing}
Avi

---
Not installed yet?
1. Join the tester Google Group with your phone's Google account: ${groupUrl}
2. Open the Play test link and tap "Become a tester": ${optInUrl}
3. Install WhoCards from Google Play.

All the steps are also on the tester page: ${signupUrl}

---
${fewerEmails[0]} the group's settings: ${groupUrl}
${fewerEmails[1]}`
}

AndroidTesterRetestEmail.PreviewProps = {
  playUrl: 'https://play.google.com/store/apps/details?id=example.package',
  groupUrl: 'https://groups.google.com/g/example-testers',
  optInUrl: 'https://play.google.com/apps/testing/example.package',
  signupUrl: 'https://example.com/android-testers',
} satisfies AndroidTesterRetestProps
