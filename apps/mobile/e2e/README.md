# Mobile e2e flows and store screenshots

Device flows for the Expo app, written with tester.army's [`e2e`](https://e2e.tester.army/docs) runner and its `@e2e-dev/mobile` engine. They run on WhoCards' own devices on Avi's Mac, never in CI, and never on another project's simulator.

```bash
pnpm -F mobile devices                 # create WhoCards iPhone 17 Pro, WhoCards iPhone 14 Plus, Pixel 9 Pro XL, WhoCards Duo
pnpm -F mobile e2e                     # every flow on WhoCards iPhone 17 Pro
pnpm -F mobile e2e --device pixel      # every flow on the Pixel 9 Pro XL emulator (Android; `duo` for the foldable)
pnpm -F mobile e2e deep-link-back      # one flow, by file name
pnpm -F mobile e2e --changed           # the flows that cover what changed since origin/main (scripts/e2e-flows.mjs)
SHOTS_DIR=/tmp/shots pnpm -F mobile e2e   # also save each flow's last screen as <flow>.png
```

`scripts/e2e.mjs` creates, boots and (iOS) slims the device with simslim first (`apps/mobile/simslim.json`), then runs `e2e run --target ios|android` on it. Devices boot without a window and a script shuts down what it booted; `SHOW_DEVICE=1` opens a window and leaves the device running. The app must already be installed: `pnpm release:check` builds and installs a Release one (see below). Reports land in `apps/mobile/.e2e/`. agent-device runs from its own state dir, `~/.agent-device-whocards` (or `AGENT_DEVICE_STATE_DIR`): a newer daemon another tool starts in the shared `~/.agent-device` makes this client refuse to run. The daemon stops itself after 5 idle minutes.

## Flows

Each `*.e2e.ts` is one flow. `support.ts` has the shared steps: a clean launch, cold deep links into the player (`mobile://play/library?q=N`, which pins the Pool's natural order so the question is known), and the Settings sheet.

- Never tap or swipe a literal point: derive it from an element's `boundingBox()` (`scripts/e2e-lint.test.mjs` fails on one).
- Selectors are accessibility labels (`exit deck`, `open settings`, `share question`, `Game: <title>`, `Theme: <label>`, `Language: <name>`), since those buttons collapse their inner text.
- The player's controls auto-hide after 3 s; flows tap the card to bring them back before tapping one.
- Deep links go to a closed app: a foregrounded app makes iOS ask "Open in WhoCards?".
- `share-question-url` is Android only: iOS's share sheet doesn't expose the link as text.
- The answer queue's offline drain has no UI signal and the Android splash padding is gone before a flow starts; jest covers both (`answer-queue.test.ts`, `splash-config.test.ts`).

## Every store screenshot in one command: `pnpm -F mobile screenshots:all`

```bash
pnpm -F mobile screenshots:all               # iOS (6.5" iPhone, iPhone Duo) and Android (Pixel), all 14 languages
pnpm -F mobile screenshots:all android       # or ios
pnpm -F mobile screenshots:all ios es he     # some languages only
```

It builds the capture app (`EXPO_PUBLIC_HIDE_STATUS_BAR=true`) and installs it on each device, captures every language, retakes only the failed ones (3 passes at most), then frames, renders the promo art, runs `store:check` and writes the review page. A language still failing at the end is listed, keeps no frames, and the command exits non-zero. Ctrl-C stops the run's e2e process and frees its device session.

## Store screenshots: `pnpm -F mobile screenshots`

`store-screens.e2e.ts` (tag `screenshots`, which `pnpm -F mobile e2e` leaves out) shoots the listing frames: Card with the toolbar, bilingual Card, Light Tabletop, Share sheet. With no `DEVICES` it captures `WhoCards iPhone 14 Plus` to `store-assets/iphone-6.5/` (gitignored; always the main checkout's `apps/mobile/store-assets/`, from any worktree, or `STORE_ASSETS=<dir>`) and checks each PNG is a size App Store Connect accepts. A matrix: `DEVICES="plus:iphone-6.5 pro:iphone-17-pro duo:duo iduo:iphone-duo"`; Google Play's phone set: `DEVICES="pixel:android-phone"`. `STORE_LANG="<language> …"` (any of the app's 14, e.g. `STORE_LANG="en es pt-br"`) shoots one set per language, each in a `<folder>/<lang>/` subfolder, in one run per device. Each frame opens by its own link (below), so no frame depends on Settings taps or on the one before it. A language's old frames are deleted before it is shot; one missing a frame afterwards keeps none and is reported, and `PASSES=<n>` retakes those up to n passes. Every frame is saved without alpha, as both stores require (needs Pillow: `python3 -m pip install Pillow`, as does `store-promo.py`). Build with `EXPO_PUBLIC_HIDE_STATUS_BAR=true` to drop the status bar (the iPhone Duo keeps its status column). On the iPhone Duo (`iduo`) the flow folds the simulator itself: Card and Share folded (1398×2034), Bilingual and Tabletop open (2853×2007) with the toolbar up; it ends each language folded. `pnpm -F mobile screenshots:review` writes `store-assets/review.html`, every shot on one page: click the ones to retake, then copy the list or the retake commands.

In a capture build (`EXPO_PUBLIC_HIDE_STATUS_BAR=true`) or the gate's test build (`EXPO_PUBLIC_TEST_BUILD=true`, which also keeps the toolbar up without `bar=1`) the play link also carries a frame's state, stored through the same setters Settings uses before the Card shows: `lang=<language>` (the app's words too, not only the Question's), `second=<language>|none`, `theme=light|dark`, `tabletop=1|0`, `sheet=share|share-ask` (opens Share once the Card is up, `share-ask` with "Ask someone" expanded) and `bar=1` (the toolbar stays up). Unknown values are ignored, and every other build ignores all of them, e.g. `mobile://play/library?q=59&view=card&lang=es&second=none&theme=dark&tabletop=0&bar=1`.

`python3 scripts/store-frames.py <folder>` frames a device folder's captures, English and every `<lang>/` subfolder, with an eyebrow and headline in that capture's language, into `store-assets/framed/<folder>/[<lang>/]` (or a second argument's folder). `python3 scripts/store-promo.py` renders the App Store promo art and the Play feature graphic in all 14 languages into `store-assets/app-store-promo/[<lang>/]` and `store-assets/play-store-promo/[<lang>/]`, English with no `<lang>/` folder. Both take their copy from `scripts/store_copy.py`, and their Cards show the Pool's own Questions. A language renders in golos-text or the bundled Noto face the app uses for its Questions, else a macOS system face (SF Pro, Hiragino Sans, Heiti TC); a script stops if no face covers every glyph, so a new string can't ship as tofu.

| Slot folder             | Accepted portrait px           | Simulator                   |
| ----------------------- | ------------------------------ | --------------------------- |
| `iphone-6.5`            | **1242×2688** or **1284×2778** | **WhoCards iPhone 14 Plus** |
| `iphone-6.7`            | 1290×2796                      | iPhone 15 Plus / 15 Pro Max |
| `iphone-6.9`            | 1320×2868                      | iPhone 16 Pro Max           |
| `ipad-13` / `ipad-12.9` | 2048×2732                      | iPad Pro 13" / 12.9"        |

The iPhone Duo slot takes its folded (1398×2034) and open (2853×2007) sizes in one set (deliver's `APP_IPHONE_DUO`); `store-frames.py` frames each at its own size.

## Before/after UI diff: `pnpm -F mobile ui-diff`

For dependency upgrades: capture the store frames on the pre-upgrade ref, then on the upgrade branch, and compare frame for frame (`shasum`). The baseline must come from the pre-upgrade ref, or it proves nothing. The script doesn't build; install each ref's Release build first.

```bash
pnpm -F mobile ui-diff capture before   # on main, its build installed
pnpm -F mobile ui-diff capture after    # on the upgrade branch, its build installed
pnpm -F mobile ui-diff compare before after
```

## Building and installing

`pnpm release:check ios|android` builds a self-contained Release app (JS embedded, no Metro) and installs it on the WhoCards device. By hand (the flows need a test build):

```bash
EXPO_PUBLIC_TEST_BUILD=true pnpm -F mobile exec expo run:ios --configuration Release --device "WhoCards iPhone 17 Pro"
EXPO_PUBLIC_TEST_BUILD=true pnpm -F mobile exec expo run:android --variant release
```

Android release builds need JDK 17 (`brew install openjdk@17`) and `.env` loaded: run Gradle through `pnpm with-env`, as `scripts/release/pre-release-check.mjs` does. A blank landing on a cold emulator is a first-paint stall on an overloaded emulator, not an app bug: boot it fresh with `-gpu host` (which `scripts/devices.mjs` does).
