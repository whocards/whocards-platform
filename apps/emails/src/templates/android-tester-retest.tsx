import {Heading, Link, Section, Text} from '@react-email/components'

import {emailBrand} from '../brand'
import {BrandButton, BrandCard, EmailShell} from '../components'

export type AndroidTesterRetestProps = Readonly<{
  playUrl: string
  groupUrl: string
  optInUrl: string
  signupUrl: string
}>

export const androidTesterRetestSubject = 'New WhoCards for Android, and one small favor'
export const androidTesterRetestPreview =
  'A new version is waiting on Google Play. Two weeks of use unlocks the Android launch.'

const whatsNew = [
  'Draw from a deck in the new Card view, like the printed WhoCards.',
  'Tabletop mode: put the phone down between you and both sides can read the card.',
  'Daily question: one question a day, at a time you pick. Turn it on in Settings.',
  'Share a question as a card image, or use Ask someone to send one to a friend.',
  'Light theme, and the whole app in all 14 languages.',
]

const fixed = [
  'Tabletop didn’t work in Pick a Card. It does now.',
  '“It didn’t download.” The steps below are clearer, and you can now send feedback from inside the app.',
]

const favor = [
  'Stay opted in. Leaving the test, even for a day, restarts the clock.',
  'Update WhoCards in Google Play.',
  'Open it a few times over the next two weeks. The easiest way: turn on Daily question in Settings and play the question when it arrives.',
  'Tell us one thing that felt off: Settings, then Send feedback.',
]

const bullets = (lines: readonly string[]) => lines.map((line) => `- ${line}`).join('\n')

export function AndroidTesterRetestEmail({
  playUrl,
  groupUrl,
  optInUrl,
  signupUrl,
}: AndroidTesterRetestProps) {
  return (
    <EmailShell preview={androidTesterRetestPreview}>
      <Text style={eyebrow}>ANDROID TEST</Text>
      <Heading style={heading}>A new WhoCards is waiting for you.</Heading>
      <Text style={paragraph}>
        Thank you for testing WhoCards on Android. A new version is ready on Google Play.
      </Text>
      <BrandCard>
        <Text style={cardHeading}>What’s new</Text>
        {whatsNew.map((line) => (
          <Text key={line} style={cardText}>
            • {line}
          </Text>
        ))}
      </BrandCard>
      <BrandCard>
        <Text style={cardHeading}>You told us, we fixed it</Text>
        {fixed.map((line) => (
          <Text key={line} style={cardText}>
            • {line}
          </Text>
        ))}
      </BrandCard>
      <Heading as="h2" style={subheading}>
        One small favor
      </Heading>
      <Text style={paragraph}>
        Google wants to see testers really using WhoCards for 14 days before it lets the app out to
        everyone on Android. Our first round was too quiet, so the 14 days start again now. Here is
        what helps most:
      </Text>
      {favor.map((line, index) => (
        <Text key={line} style={listItem}>
          {index + 1}. {line}
        </Text>
      ))}
      <Section style={buttonSection}>
        <BrandButton href={playUrl}>Update on Google Play →</BrandButton>
      </Section>
      <BrandCard>
        <Text style={cardHeading}>Not installed yet?</Text>
        <Text style={cardText}>
          1.{' '}
          <Link href={groupUrl} style={link}>
            Join the tester group
          </Link>{' '}
          with your phone’s Google account.
        </Text>
        <Text style={cardText}>
          2.{' '}
          <Link href={optInUrl} style={link}>
            Open the Play test link
          </Link>{' '}
          and tap “Become a tester.”
        </Text>
        <Text style={{...cardText, marginBottom: 0}}>3. Install WhoCards from Google Play.</Text>
      </BrandCard>
      <Text style={paragraph}>
        All the steps are also on{' '}
        <Link href={signupUrl} style={link}>
          the tester page
        </Link>
        . Stuck? Just reply to this email.
      </Text>
      <Text style={paragraph}>Thank you. You are the reason WhoCards gets to Android.</Text>
      <Text style={{...paragraph, marginBottom: 0}}>Avi</Text>
    </EmailShell>
  )
}

export function androidTesterRetestText({
  playUrl,
  groupUrl,
  optInUrl,
  signupUrl,
}: AndroidTesterRetestProps) {
  return `Thank you for testing WhoCards on Android. A new version is ready on Google Play.

What's new
${bullets(whatsNew)}

You told us, we fixed it
${bullets(fixed)}

One small favor
Google wants to see testers really using WhoCards for 14 days before it lets the app out to everyone on Android. Our first round was too quiet, so the 14 days start again now. Here is what helps most:

${favor.map((line, index) => `${index + 1}. ${line}`).join('\n')}

Update on Google Play: ${playUrl}

Not installed yet?
1. Join the tester group with your phone's Google account: ${groupUrl}
2. Open the Play test link and tap "Become a tester": ${optInUrl}
3. Install WhoCards from Google Play.

All the steps are also at ${signupUrl}. Stuck? Just reply to this email.

Thank you. You are the reason WhoCards gets to Android.

Avi`
}

const eyebrow = {
  color: emailBrand.colors.accent,
  fontSize: '13px',
  fontWeight: 700,
  letterSpacing: '1.5px',
  margin: 0,
}
const heading = {
  color: emailBrand.colors.ink,
  fontFamily: emailBrand.fonts.title,
  fontSize: '38px',
  fontWeight: 800,
  lineHeight: '44px',
  margin: '8px 0 22px',
}
const subheading = {
  color: emailBrand.colors.ink,
  fontFamily: emailBrand.fonts.title,
  fontSize: '24px',
  fontWeight: 800,
  lineHeight: '30px',
  margin: '8px 0 12px',
}
const paragraph = {
  color: emailBrand.colors.inkMuted,
  fontSize: '17px',
  lineHeight: '28px',
  margin: '0 0 18px',
}
const listItem = {...paragraph, margin: '0 0 10px'}
const cardHeading = {
  color: emailBrand.colors.ink,
  fontSize: '18px',
  fontWeight: 700,
  margin: '0 0 12px',
}
const cardText = {
  color: emailBrand.colors.inkMuted,
  fontSize: '16px',
  lineHeight: '25px',
  margin: '0 0 10px',
}
const buttonSection = {margin: '28px 0 8px', textAlign: 'center' as const}
const link = {color: emailBrand.colors.accent, textDecoration: 'underline'}

AndroidTesterRetestEmail.PreviewProps = {
  playUrl: 'https://play.google.com/store/apps/details?id=example.package',
  groupUrl: 'https://groups.google.com/g/example-testers',
  optInUrl: 'https://play.google.com/apps/testing/example.package',
  signupUrl: 'https://example.com/android-testers',
} satisfies AndroidTesterRetestProps
