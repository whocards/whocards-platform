# Testing

## Every push

`pnpm check`: oxfmt, oxlint (`--deny-warnings`) and turbo typecheck + test. Never eslint or prettier.

CI (`ci.yml`) requires **Quality gate**, **Website e2e** and the website deploy preview on `main`, and a branch must be up to date with `main` before it merges.

## Website e2e (Playwright)

`pnpm test:e2e` and `pnpm test:e2e:ssr`. Runs in CI on Ubuntu. On a macOS 13 Mac, locally:

1. Current Playwright has no Chromium for macOS 13. Pin `@playwright/test` to `1.61.1` in `apps/website/package.json`, `pnpm install`, run, then restore the pin and check `pnpm install --frozen-lockfile` is clean.
2. Warm `apps/website/.cache/og` with `pnpm build:web` first, or the web server times out re-rendering every OG image. Never clear that cache casually; a failing card-image test suspects a stale cache first.

Astro's dev toolbar intercepts clicks in the local SSR suite (Share tests), not in CI; trust CI there.

## Mobile

- Unit tests: jest, with the helpers in `apps/mobile/src/test-utils`.
- OTA safety: `pnpm mobile:fingerprint [ref]` compares the native fingerprint with the last `v*` tag (the shipped binary) and names the sources that differ; CI's **Native fingerprint** job runs it on mobile PRs against the PR's base, and red means the PR needs a binary, not an OTA.
- E2E: tester.army `e2e` flows in `apps/mobile/e2e/*.e2e.ts`, run with `pnpm --filter mobile e2e` (`--device pixel` for Android; the gate and testers use the Pixel, the nightly run the Duo). `pnpm release:nightly` runs the gate on `origin/main` in its own worktree and writes `apps/mobile/.e2e/nightly-<date>.md` there. See [apps/mobile/e2e/README.md](../../apps/mobile/e2e/README.md) and [docs/mobile/device-testing.md](../mobile/device-testing.md). They run only on Avi's Mac, on the WhoCards devices below, and gate `pnpm release`.
- A mobile coder runs the flows for the screens they changed before the PR: run the pre-flight step from the global `expo-mobile-polish` skill first, then `pnpm -F mobile e2e --changed` on iOS and `--device pixel --changed` on Android (`apps/mobile/scripts/e2e-flows.mjs` maps paths to flows; an unmapped app file runs every flow). A failure prints the flow, the step and `screen-at-failure.txt` under `apps/mobile/.e2e/results/<flow>/`: read that screen dump before touching the flow. A flow marked `flaky` passed on its retry; say so in the PR.
- Devices: WhoCards' own, from `pnpm -F mobile devices` (`apps/mobile/scripts/devices.mjs`): `WhoCards iPhone 17 Pro`, `WhoCards iPhone 14 Plus` (store screenshots), the `WhoCards Duo` foldable AVD (`WhoCards_Duo`) and the `WhoCards Pixel 9 Pro XL` AVD (`WhoCards_Pixel_9_Pro_XL`), both on Android 37.2. An AVD left on another system image is recreated on the next run. iOS ones are slimmed with simslim (`apps/mobile/simslim.json`, `brew install mobai-app/tap/simslim`) before a run. Never boot, slim or run on any other device: other projects' simulators live on the same Mac.
- Manual checks by an agent (reproducing a bug, proof screenshots): lease a simulator or emulator from `simlock` (`simlock catalog`, then `simlock lease`, or T3 Code's Device panel on the Simlock host) and release it when done; never boot one yourself. simlock comes from `factory mobile setup` on a device Mac, which installs the kinds and baselines `modules.simlock` in `.factory/config.json` declares. A lease is in Simlock's own device set, so install with `simlock simctl install <address> <app>` and drive it with agent-device. The e2e scripts boot the `WhoCards …` devices directly, so only one run per device at a time.
  - A leased device starts empty. For JS-only changes, install a Debug dev client built from the same native code and load your own Metro on a free port (`pnpm -F mobile with-env expo start --dev-client --port <port>`). Anything else needs a Release build.
  - The WhoCards Duo foldable, for manual checks: `simlock lease --platform android --baseline whocards-duo` (matches the `WhoCards_Duo` AVD; `simlock baseline list` shows its spec). A bare `--device "Pixel 9 Pro Fold"` gets the newest Android instead. Never point e2e or capture at a lease: they boot `WhoCards_Duo` themselves and find it by its AVD name (`emulatorSerial` in `devices.mjs`), and keep that match. A lease is named `simlock` on simlock's own adb server, so it can't match. Its recipe in `.factory/config.json` is a plain `--device "Pixel 9 Pro Fold" --os 37.2` lease; if `whocards-duo` is missing, it's rebuilt from that recipe.
  - The iPhone Duo leases folded. `agent-device fold open` unfolds it, and it opens in landscape: `agent-device orientation portrait`. The first fold after boot can time out; retry once.
  - agent-device screenshots leave out native alerts (the daily-question prompt), which still swallow every tap. Check `snapshot -i` for a `window` before concluding a tap does nothing.
  - In a store or dev build a link's `lang` changes the Question's Language, not the app's words; set the UI Language in Settings. A test build (`EXPO_PUBLIC_TEST_BUILD=true`) takes the whole state off the link (README, capture links).

## Review bots

Greptile and CodeRabbit review on PR open and read their config from `main`. The `skip-pr-bots` label opts a PR out of both. Both read [CODING_STANDARDS.md](../../CODING_STANDARDS.md).
