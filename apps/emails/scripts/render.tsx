import {mkdir, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'

import {render, toPlainText} from '@react-email/render'
import {buildPlayStoreUrl} from '@whocards/app-store'
import {createElement} from 'react'

import {
  AndroidTesterCheckInEmail,
  AndroidTesterCompletionEmail,
  AndroidTesterOnboardingEmail,
  androidTesterCheckInText,
  androidTesterCompletionText,
  androidTesterOnboardingText,
} from '../src/templates/android-tester-lifecycle'
import {
  AndroidTesterRecruitmentEmail,
  androidTesterRecruitmentText,
} from '../src/templates/android-tester-recruitment'
import {
  AndroidTesterRetestEmail,
  androidTesterRetestText,
} from '../src/templates/android-tester-retest'
import {
  AppLaunchAnnouncementEmail,
  appLaunchAnnouncementText,
} from '../src/templates/app-launch-announcement'
import {
  AppUpdateAnnouncementEmail,
  appUpdateAnnouncementText,
} from '../src/templates/app-update-announcement'
import {BetaValidatedEmail, betaValidatedText} from '../src/templates/buildup-beta-validated'
import {WaitlistLiveEmail, waitlistLiveText} from '../src/templates/buildup-waitlist-live'

// `pnpm email:render <template> --props '<json>' [--out <dir>]` renders one template for a hand-sent email.
const cli = parseArgs({
  allowPositionals: true,
  options: {props: {type: 'string'}, out: {type: 'string', default: 'dist'}},
})
const [template] = cli.positionals
const isComponent = (value: unknown): value is (props: object) => React.ReactNode =>
  typeof value === 'function'
if (template) {
  const module: Record<string, unknown> = await import(`../src/templates/${template}.tsx`)
  const Email = module.default
  if (!isComponent(Email)) throw new Error(`src/templates/${template}.tsx has no default export`)
  const base = Email.name.replace(/Email$/, '').replace(/^./, (c) => c.toLowerCase())
  const text = module[`${base}Text`]
  if (typeof text !== 'function')
    throw new Error(`src/templates/${template}.tsx has no ${base}Text`)
  const props: object = JSON.parse(cli.values.props ?? '{}')
  const html = await render(createElement(Email, props))
  const plain = String(text(props))
  // A missing prop renders as "undefined" rather than failing, so refuse to write it.
  if (plain.includes('undefined')) throw new Error(`Missing props:\n${plain}`)
  const subject = module[`${base}Subject`]
  const out = resolve(cli.values.out)
  await mkdir(out, {recursive: true})
  await writeFile(resolve(out, `${template}.html`), html)
  await writeFile(resolve(out, `${template}.txt`), plain)
  console.log(`Subject: ${typeof subject === 'function' ? subject(props) : subject}`)
  console.log(`Wrote ${out}/${template}.html and .txt`)
  process.exit(0)
}

// Non-production placeholders so a preview rendered without env never embeds a
// real (or real-looking, not-yet-live) tester link. Set the ANDROID_TESTER_*
// env vars to render against the verified URLs before sending.
const signupUrl = process.env.ANDROID_TESTER_SIGNUP_URL ?? 'https://example.com/android-testers'
const groupUrl =
  process.env.ANDROID_TESTER_GROUP_URL ?? 'https://groups.google.com/g/example-testers'
const optInUrl =
  process.env.ANDROID_TESTER_OPT_IN_URL ?? 'https://play.google.com/apps/testing/example.package'
const feedbackUrl = process.env.ANDROID_TESTER_FEEDBACK_URL ?? 'https://example.com/feedback'

// Store URLs have no fallback: this script produces the HTML that gets sent as
// the launch blast, so a missing env var must fail the render rather than
// silently shipping a stale/placeholder CTA (#128). Use `email:dev` (which
// renders PreviewProps) to iterate on copy without setting these.
const appStoreUrl = process.env.APP_STORE_URL
const playStoreUrl = process.env.PLAY_STORE_URL
if (!appStoreUrl || !playStoreUrl) {
  throw new Error(
    'APP_STORE_URL and PLAY_STORE_URL must both be set to render the launch-blast email. ' +
      'These intentionally have no built-in fallback — set them in the environment before ' +
      'running `pnpm email:render`. Use `pnpm email:dev` to preview the template instead.'
  )
}

const outputDirectory = resolve('dist')
await mkdir(outputDirectory, {recursive: true})

// --- Android tester recruitment ---
const androidHtml = await render(createElement(AndroidTesterRecruitmentEmail, {signupUrl}))
const androidText = androidTesterRecruitmentText({signupUrl})

// --- Android tester lifecycle (#115) ---
const onboardingHtml = await render(
  createElement(AndroidTesterOnboardingEmail, {groupUrl, optInUrl, feedbackUrl})
)
const checkInHtml = await render(createElement(AndroidTesterCheckInEmail, {feedbackUrl}))
const completionHtml = await render(createElement(AndroidTesterCompletionEmail))
const retestProps = {
  playUrl: buildPlayStoreUrl({
    source: 'email',
    medium: 'android_tester_retest',
    campaign: 'android_closed_test',
  }),
  groupUrl,
  optInUrl,
  signupUrl,
}
const retestHtml = await render(createElement(AndroidTesterRetestEmail, retestProps))

// --- App launch announcement ---
const launchHtml = await render(
  createElement(AppLaunchAnnouncementEmail, {appStoreUrl, playStoreUrl})
)
const launchText = appLaunchAnnouncementText({
  appStoreUrl,
  playStoreUrl,
  greeting: 'Hi there,',
})

// --- App update announcement (1.1.2) ---
const appUpdateHtml = await render(createElement(AppUpdateAnnouncementEmail))
const appUpdateText = appUpdateAnnouncementText()

// --- Pre-launch buildup (#96) ---
const waitlistLiveHtml = await render(createElement(WaitlistLiveEmail, {greeting: 'Hi there,'}))
const waitlistLiveTxt = waitlistLiveText({
  appUrl: 'https://whocards.cc/app?utm_source=email&utm_medium=buildup&utm_campaign=launch',
  greeting: 'Hi there,',
})
const betaValidatedHtml = await render(createElement(BetaValidatedEmail, {greeting: 'Hi there,'}))
const betaValidatedTxt = betaValidatedText({
  playUrl: 'https://whocards.cc/play?utm_source=email&utm_medium=buildup&utm_campaign=launch',
  greeting: 'Hi there,',
})

await Promise.all([
  writeFile(resolve(outputDirectory, 'android-tester-recruitment.html'), androidHtml),
  writeFile(resolve(outputDirectory, 'android-tester-recruitment.txt'), androidText),
  writeFile(
    resolve(outputDirectory, 'android-tester-recruitment.generated.txt'),
    toPlainText(androidHtml)
  ),
  writeFile(resolve(outputDirectory, 'android-tester-onboarding.html'), onboardingHtml),
  writeFile(
    resolve(outputDirectory, 'android-tester-onboarding.txt'),
    androidTesterOnboardingText({groupUrl, optInUrl, feedbackUrl})
  ),
  writeFile(resolve(outputDirectory, 'android-tester-day-7.html'), checkInHtml),
  writeFile(
    resolve(outputDirectory, 'android-tester-day-7.txt'),
    androidTesterCheckInText({feedbackUrl})
  ),
  writeFile(resolve(outputDirectory, 'android-tester-completion.html'), completionHtml),
  writeFile(
    resolve(outputDirectory, 'android-tester-completion.txt'),
    androidTesterCompletionText()
  ),
  writeFile(resolve(outputDirectory, 'android-tester-retest.html'), retestHtml),
  writeFile(
    resolve(outputDirectory, 'android-tester-retest.txt'),
    androidTesterRetestText(retestProps)
  ),
  writeFile(resolve(outputDirectory, 'app-launch-announcement.html'), launchHtml),
  writeFile(resolve(outputDirectory, 'app-launch-announcement.txt'), launchText),
  writeFile(
    resolve(outputDirectory, 'app-launch-announcement.generated.txt'),
    toPlainText(launchHtml)
  ),
  writeFile(resolve(outputDirectory, 'app-update-announcement.html'), appUpdateHtml),
  writeFile(resolve(outputDirectory, 'app-update-announcement.txt'), appUpdateText),
  writeFile(resolve(outputDirectory, 'buildup-waitlist-live.html'), waitlistLiveHtml),
  writeFile(resolve(outputDirectory, 'buildup-waitlist-live.txt'), waitlistLiveTxt),
  writeFile(resolve(outputDirectory, 'buildup-beta-validated.html'), betaValidatedHtml),
  writeFile(resolve(outputDirectory, 'buildup-beta-validated.txt'), betaValidatedTxt),
])

console.log(`Rendered emails to ${outputDirectory}`)
