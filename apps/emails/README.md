# WhoCards emails

React Email templates and the guarded Resend workflow for WhoCards.

## Preview and render

From the repository root:

```bash
pnpm email:dev
pnpm email:render
pnpm email:export
```

`email:dev` opens React Email's local preview. `email:render` writes the Android tester recruitment,
onboarding, day-7, and completion emails as HTML plus authored plain text under
`apps/emails/dist/`. `email:export` exports every template through the React Email CLI.

For a hand-sent email (the Card order templates), render one template with its props:

```bash
pnpm email:render card-order-shipped --props '{"name":"Sam","decks":3,"note":"Sorry for the wait."}' --out dist
```

It writes `<template>.html` and `<template>.txt` to `--out` (default `apps/emails/dist`) and prints
the subject. Separate note paragraphs with a blank line (`\n\n`). Each template's props are its
`PreviewProps`, minus the optional ones.

Set `ANDROID_TESTER_SIGNUP_URL` to the signup form, tester group, or landing page you want the CTA
to open. Preview/render use a non-production placeholder if it is absent; sending requires it.
Set `ANDROID_TESTER_GROUP_URL` to the tester Google Group, `ANDROID_TESTER_OPT_IN_URL` to the
verified Google Play Closed Testing opt-in URL, and `ANDROID_TESTER_FEEDBACK_URL` to the tester
feedback form or contact route. Rendered previews use safe placeholders when these are absent; do
not send onboarding until the group and opt-in flow have been verified with a Google account outside
the owner account.

`email:render` also requires `APP_STORE_URL` and `PLAY_STORE_URL` to render the launch-blast email
(`app-launch-announcement`). Unlike the Android tester URLs, these have **no fallback** — the
render throws if either is missing, so a forgotten env var can't ship a stale CTA (#128). Build them
with `buildAppStoreUrl` / `buildPlayStoreUrl` from `@whocards/app-store`, which is also the single
source of truth for the App Store id and Android package (also consumed by the website). To iterate
on the template's copy without setting these, use `email:dev`, which renders `PreviewProps` instead.

## Start a new email

1. Copy `src/templates/starter.tsx`. It uses the shell every email shares: the WHO?CARDS logo, a
   hero image, the body blocks from `src/components/blocks.tsx`, one `EmailAction` and the footer.
2. Make the hero. `pnpm email:hero <name> --card "Could you draw a few Cards for me?"` puts the
   email's one question on a WhoCard lying on a deck (height 360). For a poster-style headline,
   `pnpm email:hero <name> "Fourteen days," "*a few good* _Questions_"` sets it in Aptly on the maze
   (height 300; `*word*` is yellow, `_word_` is violet). Both write
   `apps/website/public/email/<name>-hero.png` and need Google Chrome installed.
3. Write the plain-text twin next to the component and render both from `scripts/render.tsx`.

Buttons are images too, because Gmail iOS dark mode recolours CSS buttons. A new or changed label
needs `pnpm email:button "<label>"`, which writes `apps/website/public/email/button-<label>.png`;
`brand-button.test.tsx` fails until it exists.

Images load from `https://whocards.cc/email/`, so they show once the website deploys. Gmail can't
load Aptly, which is why the headline is an image; keep everything else essential in live text, and
give every template `PreviewProps` so the button test renders it.

## Resend configuration

Add these values to the repository's uncommitted `.env` file:

```dotenv
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL="WhoCards <hello@whocards.cc>"
ANDROID_TESTER_SIGNUP_URL=https://your-real-signup-url.example
ANDROID_TESTER_GROUP_URL=https://groups.google.com/g/your-tester-group
ANDROID_TESTER_OPT_IN_URL=https://play.google.com/apps/testing/com.whocards.mobile
ANDROID_TESTER_FEEDBACK_URL=https://whocards.cc/contact?about=android-test
EMAIL_TEST_RECIPIENT=you@example.com
```

Before using `hello@whocards.cc`, add and verify `whocards.cc` in Resend, including the DNS records
Resend provides. The `From` value must use that verified domain. Until the domain is verified,
Resend's onboarding sender is only suitable for the account owner's address and must not be used for
a real campaign.

The send helper is exported from `@whocards/emails/resend`. It sends one recipient at a time and
accepts both React and plain-text bodies. A production audience/campaign workflow should handle
consent, unsubscribe links, suppression, batching, and delivery reporting before it is added.

## Send one guarded test

No command sends by default. To send exactly one test message to `EMAIL_TEST_RECIPIENT`, opt in for
that invocation:

```bash
EMAIL_TEST_SEND_CONFIRMED=true pnpm email:test-send
```

The command validates every variable, prefixes the subject with `[TEST]`, and only accepts one valid
email address. It is intentionally not a bulk-send command.

Recommended production subject: **The WhoCards app is almost here — want in early?**

Preview text: **We’re looking for Android testers to help shape the first WhoCards app release.**
