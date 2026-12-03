# Mobile motion: WhoCards appendix

The project half of the global `mobile-feature-motion` skill. The skill holds the method; this page holds where things live here. Motion taste is in [DESIGN.md](../DESIGN.md) (the paragraph starting "Motion should explain continuity").

## Where motion lives

- Tokens: `apps/mobile/src/lib/motion.ts` (`MOTION_DURATION`, `MOTION_EASING`, `motionDuration(ms, reduceMotion)`). Set `DEV_SPEED` to `0.25` locally to watch a move in slow motion; never commit it.
- Direction: `apps/mobile/src/lib/swipe-direction.ts` owns the swipe threshold, flick speed, Next/Back sign and the RTL flip; `swipe-direction-store.ts` keeps the learned direction. Gestures, the play bar's arrows and the Card's turn all read from them.
- The player: `apps/mobile/src/components/unified-player.tsx`. The edge nudge (`nudgeHome`, `NUDGE_*`) and the Flip and Slide drags are there.
- Haptics: `apps/mobile/src/lib/haptics.ts`.
- Settings sheet pages, height and title crossfade: `apps/mobile/src/components/settings-modal.tsx`; platform styles in `lib/sheet-theme.ts` and `sheet-theme.ios.ts`.

## Testing here

- Jest helpers are in `apps/mobile/src/test-utils`. `reanimated-mock.ts` settles every animation at once, and `ui-snapshot.ts` keeps only what moves a pixel.
- Devices, simlock leases and e2e: [docs/agents/testing.md](../agents/testing.md#mobile).
- RTL is not forced (`I18nManager.forceRTL` is never called). Hebrew is the RTL check language.
- The Android check device is the WhoCards Duo foldable, which has a taskbar.

## Avi's phone

- Avi checks motion on his iPhone 17 Pro and Pixel 9a through the `device-loop` skill.
- Batch everything in flight into one build, and send it with a checklist: the commit, what changed, and where to look.
- A look change that only an agent flagged goes to Avi as a question. Never bundle it into a PR.

## Over the air

- The 1.1.x line ships JS over the air against the 1.1.0 binary.
- The Hebrew, Chinese and Japanese fonts are subset to the characters in use, so a new glyph needs a binary.
- Editing `apps/mobile/package.json` or native config changes the fingerprint and blocks the OTA.
