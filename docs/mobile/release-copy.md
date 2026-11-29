# WhoCards mobile: release copy for the version after v1.1.0

Draft. English, 13 machine-drafted translations, OTA templates.
Needs from Avi: pick the version number, approve the promo text and description, get the translations checked.
Supersedes the "What's New, v1 release notes" block in [store-listing.md](store-listing.md) for this release.

The store copy lives in [`apps/mobile/fastlane/copy/`](../../apps/mobile/fastlane/copy), the only place to edit it; this file keeps the notes. Upload: [apps/mobile/fastlane/README.md](../../apps/mobile/fastlane/README.md).

## 1. What's New, English

### App Store "What's New" (limit 4000)

[`en/whats_new.app_store.txt`](../../apps/mobile/fastlane/copy/en/whats_new.app_store.txt)

### Google Play release notes (limit 500)

[`en/whats_new.txt`](../../apps/mobile/fastlane/copy/en/whats_new.txt)

### TestFlight "What to Test"

```
Turn on Daily question in Settings and tap the notification when it arrives, send a question with Share, then Ask someone, and switch Language to check the menus follow.
```

(169/4000)

## 2. Store listing changes, English

| Field                   | Store     | Verdict                                                                                                             |
| ----------------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| Name / Title (30)       | both      | Stays `WhoCards` (8/30).                                                                                            |
| Subtitle (30)           | App Store | Stays. Candidates A/B/C in store-listing.md are still the open pick; nothing new changes it.                        |
| Promotional text (170)  | App Store | Change for this release, text below. Revert to candidate A when the release is old news.                            |
| Keywords (100)          | App Store | Stays. Candidate C is at 96/100, so there is no room for a new word, and none of the new features is a search term. |
| Description (4000)      | App Store | Change: three paragraphs, text below.                                                                               |
| Short description (80)  | Play      | Stays. Candidates A/B/C still the open pick.                                                                        |
| Full description (4000) | Play      | Change: same text as the App Store description.                                                                     |

### Promotional text (limit 170)

[`en/promotional_text.txt`](../../apps/mobile/fastlane/copy/en/promotional_text.txt)

### Description, both stores (limit 4000)

Three edits; every other paragraph is the current text, untouched (its em dashes included).

1. PLAY ANYWHERE, IN ANY LANGUAGE: adds the app's own Language, Second language and Tabletop mode.
2. New section A QUESTION A DAY, after OFFLINE READY.
3. SHARE A MOMENT: adds Ask someone.

[`en/description.txt`](../../apps/mobile/fastlane/copy/en/description.txt)

## 3. What's New in every language

**Every translation is machine-drafted and awaits a native-speaker check. Do not submit one unchecked.**

One text per language, written to fit Play's 500 characters, so it serves both stores. Feature names
(Daily question, Ask someone, Card animation, Slide, Flip, Settings, Gameplay, Send feedback) are
copied from the app's own catalogs in `apps/mobile/src/i18n`, so the note names what the player sees.

Store locale notes:

- `jp` is the stores' `ja`.
- `zh` in the app is Traditional Chinese, so this text goes to the Traditional locale (`zh-Hant` / `zh-TW`). store-listing.md's plan says `zh-Hans`; that needs a decision, see section 5.
- Serbian (`sr`) is Play only; App Store Connect has no Serbian locale.
- `pt` is Portugal (`pt-PT`), `pt-br` is Brazil (`pt-BR`).

Each language's text is `apps/mobile/fastlane/copy/<lang>/whats_new.txt` ([folder](../../apps/mobile/fastlane/copy)). `pnpm -F mobile store:check` counts every file against each store's limit.

## 4. OTA update note

Players never see this; it labels the update in the EAS dashboard. `mobile-release.yml` already labels
the update that rides a tag with the tag name, so this template is for hand-run patches
(`pnpm -F mobile eas:update --message "..."`).

Message template:

```
v<store version> patch <n>: <what changed, in a few words> (<short sha>)
```

"What changed" line for a first patch, template:

```
Patch 1 for v<store version>: fixes <the bug, as a player would describe it>. No new features, nothing to set up.
```

## 5. Claims left out or softened

- **Version number.** app.json still says 1.1.0, the branch is `chore/mobile-release-1-1-0`, and one commit calls this v1.2.0. The copy names no version.
- **Light mode, Tabletop mode, Pick a Card, Share Card images.** Already in v1.1.0 per CHANGELOG.md, so not listed as new. Tabletop and Second language go into the description only, where they were missing.
- **Tabletop shows one language per side.** Merged after v1.1.0, but the later animation rework rebuilt that layout and I did not confirm on a device what it shows now. Left out.
- **iPhone Duo layout.** The fix is in the code; I left a named device out of public notes. Add a line if you want it.
- **iOS share sheet freeze fix and the status bar following the Theme.** Real fixes, but I could not tell whether v1.1.0 players ever saw those bugs. Left out.
- **"Card animation: Slide or Flip".** The setting is on the Gameplay page in both Views; it was built for Full view and I did not confirm on a device what it changes in Card view. Worded as a setting, with no promise about either View.
- **Daily question arrives "at the time you pick".** Default is 18:00 and the app asks once, on the second open. The notes do not say it is on by default, because it is not.
- **"With your name on it".** The name is optional and shows on the web page the friend opens. Worded as "if you like".
- **Update screen for builds below the minimum version.** Reachable, but not something to announce.
- **Chinese locale.** The app's `zh` catalog is Traditional; the listing plan says `zh-Hans`. The draft follows the app. A Simplified text is not written.
- **Landscape.** app.json went from `default` orientation at v1.1.0 to `portrait`. Not mentioned anywhere; check whether the current description or screenshots imply landscape.
- **Description paragraphs I did not touch** still carry em dashes and the line "Switch language mid-game and your preference is remembered" is gone from my version of the languages paragraph, folded into "follows the language you choose".

<details><summary>For AI</summary>

Evidence on HEAD (`c6d73cb`), all under `apps/mobile/src`:

- Daily question: `lib/notification-store.ts` (`ASK_ON_OPEN = 2`, `DAILY_HOUR = 18`, `listenForPromptTaps`), wired in `app/_layout.tsx`; switch and time in `components/settings-modal.tsx`. PRs [#381 🔀](https://github.com/whocards/whocards-platform/pull/381), [#399 🔀](https://github.com/whocards/whocards-platform/pull/399), [#401 🔀](https://github.com/whocards/whocards-platform/pull/401), [#411 🔀](https://github.com/whocards/whocards-platform/pull/411).
- Ask someone: `components/share-modal.tsx` (`share.ask`, `share.namePlaceholder`, `sendAsk`). PR [#457 🔀](https://github.com/whocards/whocards-platform/pull/457).
- App in the player's Language: `lib/i18n.ts` loads 14 catalogs from `i18n/*.json`; none of them exist at `v1.1.0`. PR [#467 🔀](https://github.com/whocards/whocards-platform/pull/467).
- Settings on one screen plus Gameplay page (View, Second language, Tabletop mode, Card animation), Send feedback: `components/settings-modal.tsx`. PRs [#462 🔀](https://github.com/whocards/whocards-platform/pull/462), [#458 🔀](https://github.com/whocards/whocards-platform/pull/458), [#459 🔀](https://github.com/whocards/whocards-platform/pull/459).
- CJK: bundled Noto Sans SC/JP subset and full-width sizing. PRs [#452 🔀](https://github.com/whocards/whocards-platform/pull/452), [#469 🔀](https://github.com/whocards/whocards-platform/pull/469).
- Not verified on a device: nothing here was run; all checks are code reading.
- Wording: store copy uses lowercase question, card, deck, as store-listing.md does; UI labels keep the app's capitals. No glossary-banned word is used ("Tabletop mode" and "Gameplay" are the app's own labels).

</details>
