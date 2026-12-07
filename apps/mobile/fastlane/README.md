# Store metadata with fastlane

Pushes listing text, release notes and screenshots to App Store Connect and Google Play, from your Mac.
Metadata only: EAS still builds, uploads and submits every binary. Every run is a dry run unless you add `upload:true`.

```sh
pnpm -F mobile store:check                              # build + limit-check the tree, no keys needed
pnpm -F mobile store:status                             # read only: versions, screenshot sets, What to Test, copyright, alpha version codes; not during an Android upload (Play allows one open edit)
pnpm -F mobile store:ios                                # dry run: checks the key, lists the locales an upload adds
pnpm -F mobile store:ios upload:true version:1.1.0 only:text   # full listing per language; version: when none is editable
pnpm -F mobile store:android upload:true only:text      # release notes on the alpha release, full listing per language
pnpm -F mobile store:ios upload:true only:screenshots   # replaces the screenshots in every locale it has
```

Edit copy in `fastlane/copy/<app language>/`, nowhere else. The 13 translations are machine-drafted: get them checked before an upload.

**A language has every listing file or none.** With all of them it gets a full listing on both stores. With none it gets Play release notes only and stays off the App Store. Anything in between fails the check, naming the language and the missing files.

Screenshots live in one place for every checkout and worktree: the main checkout's `apps/mobile/store-assets/` (gitignored). `STORE_ASSETS=<dir>` overrides it.

## One-time setup (owner)

1. `brew install fastlane` (or `brew upgrade fastlane`; 2.241.2 fixes spaceship advisories).
2. App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys: generate a key with the **App Manager** role. Download the `.p8` (once only) and keep it outside the repo, e.g. `~/.appstoreconnect/AuthKey_<KEYID>.p8`.
3. Google Cloud: a service account with a JSON key; in Play Console → Users and permissions, invite its email with access to WhoCards and the "Release apps to testing tracks" and "Manage store presence" permissions. Keep the JSON outside the repo.
   The stats page's `APP_STORE_CONNECT_*` and `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` are read-only report keys, so they are not reused here.
4. Add to the repo root `.env` (gitignored; `pnpm with-env` loads it):

   ```sh
   ASC_API_KEY_ID=ABC123DEFG
   ASC_API_ISSUER_ID=00000000-0000-0000-0000-000000000000
   ASC_API_KEY_PATH=~/.appstoreconnect/AuthKey_ABC123DEFG.p8
   PLAY_SERVICE_ACCOUNT_JSON_PATH=~/.play/whocards-service-account.json
   ```

   A missing variable or file stops the lane with its name. `*.p8` and `*service-account*.json` are gitignored repo-wide.

<details><summary>For AI</summary>

## What each lane does

Both lanes first run `scripts/store-metadata.js`: it reads `fastlane/copy/`, fails on any store character limit, unknown language or field, or incomplete listing, and writes `<store-assets>/fastlane/{ios,android}/` (wiped each run). `only:screenshots` also fails when no framed screenshots exist.

`<store-assets>` is what `scripts/store-assets-dir.sh` prints: `$STORE_ASSETS`, else the parent of `git rev-parse --git-common-dir` + `apps/mobile/store-assets`, the same folder from the main checkout and every worktree. `capture-screenshots.sh`, `ui-diff.sh`, `store-frames.py`, `store-promo.py` (via `store_copy.STORE_ASSETS`), `store-metadata.js` and the Fastfile all use it.

### Listed and notes-only languages

Listing files: `subtitle.txt`, `keywords.txt`, `promotional_text.txt`, `description.txt`, `play_short_description.txt`; a language needs the ones with a target in a store it has (Serbian, Play only: `description.txt` and `play_short_description.txt`; any App Store-only file there is ignored).

- Listed (all present): every field below, plus screenshots and the feature graphic.
- Notes-only (none present): `changelogs/default.txt` on Play only. No App Store locale, no screenshots, so neither store gets a half-empty listing.
- supply saves a listing for every locale folder even when it holds only a changelog, which Google rejects (`This app has no title for language fr-FR`); the Fastfile's `SkipEmptyListings` skips that save for folders with no listing file.

### `fastlane ios metadata` (`deliver`)

- Dry run: makes the API token, finds the app, warns when no version is editable (an upload then needs `version:X.Y.Z`), and prints the locales the App Store has and which ones an upload adds (a new version starts with the live version's locales). `deliver` has no metadata dry run, so text and screenshots are not checked until upload.
- `upload:true`: `deliver` with `skip_binary_upload`, `submit_for_review: false`, `automatic_release: false`. It opens an HTML preview and asks before uploading.
- Edits the version in "Prepare for Submission"; `version:1.1.0` creates or renames it first.
- Text per listed locale: `name.txt` (WhoCards), `subtitle.txt`, `keywords.txt`, `description.txt`, `promotional_text.txt`, `release_notes.txt`, `support_url.txt` (https://whocards.cc/contact), `marketing_url.txt` (https://whocards.cc), `privacy_url.txt` (https://whocards.cc/legal/pp, the live en-US value; App Information needs one per localization). Name, subtitle and privacy URL sit on App Information, the rest on the version. The constants are in `CONSTANTS` in `store-metadata.js`, not in `copy/`.
- TestFlight **What to Test**: after the text, each locale's `release_notes.txt` goes on the newest build of that version (4000 characters, the same limit as the notes). Skipped with a warning when the version has no build yet, and with `only:screenshots`.
- Screenshots: `overwrite_screenshots: true`, so each locale with screenshots loses its old ones first. Sources: `<store-assets>/framed/iphone-6.5` (6.5" slot, 1284×2778) and `<store-assets>/framed/iphone-duo` (1398×2034 folded, 2853×2007 open; deliver 2.242 maps both to `APP_IPHONE_DUO`).

### `fastlane android metadata` (`supply`)

- Dry run: `validate_only: true`, so Google validates the whole edit and nothing is committed.
- `track:` defaults to `alpha`; `version_code:` defaults to the highest version code on that track.
- Text: release notes per locale on that track's release (from `changelogs/default.txt`); per listed locale `title.txt` (WhoCards), `short_description.txt` (80), `full_description.txt` (4000). Google accepts a new locale with those three and no localized graphics (validated with a fixture 2026-11-29).
- Images, listed locales only: `phoneScreenshots` from `<store-assets>/framed/android-phone`, `featureGraphic` from `<store-assets>/play-store-promo`. supply replaces each locale's screenshots.

## Screenshots

Captured and framed outside this tool, as `apps/mobile/e2e/README.md` describes:

```sh
DEVICES="plus:iphone-6.5 iduo:iphone-duo" STORE_LANG="en da de ..." pnpm -F mobile screenshots
DEVICES="pixel:android-phone" STORE_LANG="en da de ..." pnpm -F mobile screenshots
python3 scripts/store-frames.py iphone-6.5   # and iphone-duo, android-phone
python3 scripts/store-promo.py
```

English is read from the device folder's root or its `en/` subfolder.

## Language map

| App   | App Store | Play  |
| ----- | --------- | ----- |
| da    | da        | da-DK |
| de    | de-DE     | de-DE |
| en    | en-US     | en-US |
| es    | es-ES     | es-ES |
| fr    | fr-FR     | fr-FR |
| he    | he        | iw-IL |
| hu    | hu        | hu-HU |
| jp    | ja        | ja-JP |
| pl    | pl        | pl-PL |
| pt    | pt-PT     | pt-PT |
| pt-br | pt-BR     | pt-BR |
| ro    | ro        | ro    |
| sr    | (none)    | sr    |
| zh    | zh-Hant   | zh-TW |

The app's `zh` is Traditional Chinese, so it maps to the Traditional locales. No Simplified text exists.

## Copy files

`fastlane/copy/<lang>/`:

- `whats_new.txt`: release notes for both stores (Play limit 500, App Store 4000).
- `whats_new.app_store.txt`: App Store notes when they differ (none today).
- `subtitle.txt`: App Store, 30.
- `keywords.txt`: App Store, comma-separated, 100.
- `promotional_text.txt`: App Store, 170.
- `description.txt`: App Store description and Play full description, 4000.
- `play_short_description.txt`: Play short description, 80.

The limits are hard. A commit touching this folder runs `node scripts/store-metadata.js --check` and fails over any of them; jest checks the committed copy in `pnpm check` and CI. Translations run up to 30% longer than English (1.1.2: en 387, de 491), so draft the long languages against the limit, not the English.

## Still manual

- App Store Connect: attach the EAS build to the version, answer export compliance, submit for review, release. TestFlight "What to Test" is not set by this lane.
- Play Console: send the edit for review if managed publishing is on, promote alpha → production, roll out.

</details>
