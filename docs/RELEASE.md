# Releasing the mobile app

Two kinds of release. **Binary**: `pnpm release` on a clean `main`, CI builds and submits, then the
stores by hand. **OTA patch**: `pnpm mobile:ota "<message>"`, JS and assets only, refused unless the
live store binary can take it. Next binary is **1.1.0** (the live binary is 1.0.1 on Expo SDK 56; the app is now on 58, so no
OTA reaches it).

`[cmd]` = run in a terminal. `[console]` = App Store Connect, Play Console or Expo dashboard.

<details><summary>For AI</summary>

Why the pipeline looks like this: [ADR-0005](adr/0005-mobile-release-pipeline.md). Install a build
on a phone: [device-testing.md](mobile/device-testing.md). Store text drafts:
[release-copy.md](mobile/release-copy.md); console-only store settings: [store-listing.md](mobile/store-listing.md).

</details>

## Binary release

1. `[cmd]` `git switch main && git pull`. Tree clean, CI green on `main`.
2. `[cmd]` Refresh store screenshots if any screen changed:
   `STORE_LANG="en es …" pnpm -F mobile screenshots` (iPhone 6.5" by default),
   `DEVICES="pixel:android-phone" …` for Play. Options in `apps/mobile/scripts/capture-screenshots.sh`.
   Every checkout and worktree writes to and reads from the main checkout's `apps/mobile/store-assets/`
   (`STORE_ASSETS=<dir>` overrides).
3. `[cmd]` `pnpm release`. Runs the device e2e gate on this Mac, picks the version from commits,
   writes `CHANGELOG.md`, syncs `apps/mobile/app.json`, commits, tags `vX.Y.Z`, pushes, creates the
   GitHub Release (the token comes from `gh auth token` when `GITHUB_TOKEN` is unset).
   `pnpm release:dry` previews it.
4. `[console]` Watch `mobile-release.yml` on the tag: quality gate, `eas build` both platforms,
   `eas submit` to TestFlight and the Play **alpha** track. ~35 min.
5. `[cmd]` Upload store text and screenshots: fastlane lanes, see
   [apps/mobile/fastlane/README.md](../apps/mobile/fastlane/README.md). Fallback: paste from
   `release-copy.md` and drag the main checkout's `apps/mobile/store-assets/` folders into each console by hand.
6. `[console]` Smoke the TestFlight and Play alpha builds on a real iPhone and Android phone: launch,
   play and swipe, language switch + RTL (Hebrew), language survives relaunch, share and open a
   shared link, offline then reconnect, daily-question notification.
7. `[console]` App Store Connect: pick the build, paste What's New, submit for App Review. Release
   when approved.
8. `[console]` Play Console: promote the alpha release to production. **Blocked** until Google
   grants production access (12 testers opted in for 14 straight days on the closed track, then
   Google's review). Until then Android stays on alpha.
9. `[console]` App Privacy (Apple) and Data Safety (Play) must match what the binary does. Re-check
   on every binary: device id, PostHog analytics and crash data, and **local notifications** (the
   daily question, scheduled on device, no push server, nothing collected). Policy:
   whocards.cc/legal/pp. Tables in [store-listing.md](mobile/store-listing.md).

<details><summary>For AI</summary>

- `pnpm release` flags and the gate's cache: the header of `scripts/release/pre-release-check.mjs`.
  Its full output is in `apps/mobile/.e2e/gate-<platform>.log`; the terminal shows one line per step and the
  failing lines. `pnpm release minor|patch|major` forces the bump. release-it refuses off `main`,
  dirty, or without upstream. `release:dry` skips hooks, so it never runs the gate.
- The tag workflow runs only while the repo variable `EAS_RELEASE_ENABLED` is `true`. `EXPO_TOKEN`
  is the only CI secret; the ASC API key and Play service-account key live on EAS.
- Changelog lists only commits touching `apps/mobile` or `packages`.
- Build numbers are EAS-remote and auto-increment; only `expo.version` in `app.json` is ours.
- Same-version rebuild for a test track: `pnpm mobile:rebuild:ios` / `:android` (e2e gate, build,
  submit, no tag). Apple refuses a second build of a version already released, so a native fix for
  App Store users needs a real `pnpm release`.
- When Android goes public, flip `PUBLIC_APP_ANDROID_LAUNCHED=true` on the website (Netlify) so
  `/app` stops routing Android to `/android-testers`.
- Bad binary: halt the Play staged rollout or the App Store phased release, ship a fixed build. An
  OTA cannot replace native code.

</details>

## OTA patch release

1. `[cmd]` On `main` at the commit to ship: `pnpm mobile:ota "v1.1.0 patch 1: <what> (<sha>)"`.
2. It prints the local fingerprint and the live store build's runtime version per platform, and
   publishes to `production` (iOS then Android) only if both match. Otherwise: "needs a new
   binary", do a binary release.

**May go in:** JS and assets. **Needs a binary instead:** any dependency bump, any `app.json`
change, a config plugin change, anything under `apps/mobile/modules`, and any edit to
`apps/mobile/package.json` (its scripts too) or `apps/mobile/.gitignore`: both are in the fingerprint. The guard catches native
changes, not a JS-only dependency bump: that one is on you.

**Roll back:** `[cmd]` `pnpm mobile:eas update:rollback` (picks the group interactively,
republishes the previous update or the embedded bundle). Or ship a fixed OTA.

<details><summary>For AI</summary>

- Guard: `scripts/release/ota.mjs` (test `ota.test.mjs`). Local value from
  `npx expo-updates runtimeversion:resolve --platform <p>`; live value from
  `eas build:list --status finished --build-profile production --distribution store --limit 1 --json`
  → `runtime.version`. "Latest finished store build" is not always the one users run: right after a
  binary is built, the old one is still live until review passes.
- Publishes per platform because `--platform all` also exports web, and the web static render
  crashes (`window is not defined` on 1.1.0, `setColorScheme is not a function` now).
- An OTA right after a binary from the same commit carries nothing new, so the tag workflow has no
  OTA step.

</details>

## Waiting for the first OTA (1.1.1)

- Native-speaker checks of the machine-drafted translations.
- [#456 📋](https://github.com/whocards/whocards-platform/issues/456) Pick a Card: slide the Card
  away instead of flipping it back.
- PostHog re-key: `TODO(accounts)` in `apps/mobile/src/lib/observability.ts`.
- [#195 📋](https://github.com/whocards/whocards-platform/issues/195) animate the light-mode
  background texture.
- Nits from [#348 📋](https://github.com/whocards/whocards-platform/issues/348): empty gap in
  Android's daily-question dialog; no Share in Pick a Card's play bar.

**Needs the next binary, not an OTA:** iPad support. Left out of 1.1.0: turning it on is one-way on
the App Store, iOS 27 no longer honours the full-screen portrait lock on iPad, and it needs iPad
screenshots in 14 languages.

## Only the owner

- Run `pnpm release` (device e2e on his Mac, pushes the tag that ships).
- Run `pnpm mobile:ota` (publishes to every installed binary with a matching runtime).
- App Review submission, release, Play promotion, App Privacy and Data Safety forms.
- Android production access with Google; the closed-test cohort.
- Credentials: `eas credentials`, `EXPO_TOKEN`, the `EAS_RELEASE_ENABLED` variable. Local
  `credentials.json` is gitignored because it holds a plaintext cert password.
