import {Hr, Link, Section, Text} from '@react-email/components'

import {emailBrand} from '../brand'
import {BrandButton, EmailShell} from '../components'

export type AndroidTesterRetestProps = Readonly<{
  playUrl: string
  groupUrl: string
  optInUrl: string
  signupUrl: string
}>

export const androidTesterRetestSubject = 'Could you open WhoCards a few times?'
export const androidTesterRetestPreview =
  'Google needs 14 days of real testers using WhoCards. The clock starts again now.'
const heading = 'I need your help for 14 days'

const intro = [
  'Google only lets WhoCards out to everyone on Android after 14 days of real testers using it. The first round was too quiet, so the 14 days start again now.',
  'Could you update WhoCards in Google Play and open it a few times over the next two weeks? Please stay opted in too, because leaving even for a day restarts the clock.',
  'I added a Card view where you draw from a Deck like the printed cards. Turn on Daily question in Settings for one Question a day, so you don’t have to remember.',
]
const outro =
  'Reply to this email if you get stuck or notice anything off. It comes straight to me.'

export function AndroidTesterRetestEmail({
  playUrl,
  groupUrl,
  optInUrl,
  signupUrl,
}: AndroidTesterRetestProps) {
  return (
    <EmailShell
      hero={{file: 'android-tester-retest-hero.png', alt: heading}}
      preview={androidTesterRetestPreview}
    >
      {intro.map((line) => (
        <Text key={line} style={paragraph}>
          {line}
        </Text>
      ))}
      <Section style={buttonSection}>
        <BrandButton href={playUrl}>Update on Google Play</BrandButton>
      </Section>
      <Text style={paragraph}>{outro}</Text>
      <Text style={paragraph}>
        Thanks for helping me with this,
        <br />
        Avi
      </Text>
      <Hr style={rule} />
      <Text style={stepsHeading}>Not installed yet?</Text>
      <Text style={step}>
        1.{' '}
        <Link href={groupUrl} style={link}>
          Join the tester Google Group
        </Link>{' '}
        with your phone’s Google account.
      </Text>
      <Text style={step}>
        2.{' '}
        <Link href={optInUrl} style={link}>
          Open the Play test link
        </Link>{' '}
        and tap “Become a tester”.
      </Text>
      <Text style={step}>3. Install WhoCards from Google Play.</Text>
      <Text style={{...step, margin: '14px 0 0'}}>
        All the steps are also on{' '}
        <Link href={signupUrl} style={link}>
          the tester page
        </Link>
        .
      </Text>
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

Update on Google Play: ${playUrl}

${outro}

Thanks for helping me with this,
Avi

---
Not installed yet?
1. Join the tester Google Group with your phone's Google account: ${groupUrl}
2. Open the Play test link and tap "Become a tester": ${optInUrl}
3. Install WhoCards from Google Play.

All the steps are also on the tester page: ${signupUrl}`
}

const paragraph = {
  color: emailBrand.colors.ink,
  fontSize: '17px',
  lineHeight: '27px',
  margin: '0 0 18px',
}
const buttonSection = {margin: '30px 0', textAlign: 'center' as const}
const rule = {borderColor: emailBrand.colors.cardMuted, margin: '28px 0 24px'}
const stepsHeading = {
  color: emailBrand.colors.accent,
  fontSize: '15px',
  fontWeight: 700,
  lineHeight: '22px',
  margin: '0 0 8px',
}
const step = {
  color: emailBrand.colors.inkMuted,
  fontSize: '15px',
  lineHeight: '23px',
  margin: '0 0 6px',
}
const link = {color: emailBrand.colors.accent, textDecoration: 'underline'}

AndroidTesterRetestEmail.PreviewProps = {
  playUrl: 'https://play.google.com/store/apps/details?id=example.package',
  groupUrl: 'https://groups.google.com/g/example-testers',
  optInUrl: 'https://play.google.com/apps/testing/example.package',
  signupUrl: 'https://example.com/android-testers',
} satisfies AndroidTesterRetestProps
