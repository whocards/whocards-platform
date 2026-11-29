# Store metadata with fastlane

Pushes listing text, release notes and screenshots to App Store Connect and Google Play, from your Mac.
Metadata only: EAS still builds, uploads and submits every binary. Every run is a dry run unless you add `upload:true`.

```sh
pnpm -F mobile store:check                              # build + limit-check the tree, no keys needed
pnpm -F mobile store:ios                                # dry run: checks the key, uploads nothing
pnpm -F mobile store:ios upload:true only:text          # release notes, promo text, description
pnpm -F mobile store:android upload:true only:text      # release notes on the alpha release, description
pnpm -F mobile store:ios upload:true only:screenshots   # replaces the screenshots in every locale it has
```

Edit copy in `fastlane/copy/<app language>/`, nowhere else. The 13 translations are machine-drafted: get them checked before an upload.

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

Both lanes first run `scripts/store-metadata.js`: it reads `fastlane/copy/`, fails on any store character limit, unknown language or field, and writes `store-assets/fastlane/{ios,android}/` (gitignored, wiped each run). `only:screenshots` also fails when no framed screenshots exist.

### `fastlane ios metadata` (`deliver`)

- Dry run: makes the API token, finds the app, prints the editable App Store version. `deliver` has no metadata dry run, so nothing else is checked until upload.
- `upload:true`: `deliver` with `skip_binary_upload`, `submit_for_review: false`, `automatic_release: false`. It opens an HTML preview and asks before uploading.
- Edits the version in "Prepare for Submission"; `version:1.2.0` creates or renames it first.
- Text: `release_notes` (What's New) per locale, `promotional_text` and `description` for en-US only. Name, subtitle and keywords are not uploaded; store-listing.md's candidates are unresolved, so the live values stay.
- Screenshots: `overwrite_screenshots: true`, so each locale with screenshots loses its old ones first. Sources: `store-assets/framed/iphone-6.5` (6.5" slot) and `store-assets/framed/iphone-duo` (deliver detects the Duo slot by size).

### `fastlane android metadata` (`supply`)

- Dry run: `validate_only: true`, so Google validates the whole edit and nothing is committed.
- `track:` defaults to `alpha`; `version_code:` defaults to the highest version code on that track.
- Text: release notes per locale on that track's release (from `changelogs/default.txt`), `full_description` for en-US only. Title and short description keep their live values.
- Images: `phoneScreenshots` from `store-assets/framed/android-phone`, `featureGraphic` from `store-assets/play-store-promo`. supply replaces each locale's screenshots.
- A locale with no Play listing yet makes supply save an empty listing; if validation complains, add that language's listing in Play Console first.

## Screenshots

Captured and framed outside this tool, as `apps/mobile/e2e/README.md` describes:

```sh
DEVICES="plus:iphone-6.5 iduo:iphone-duo" STORE_LANG="en da de ..." pnpm -F mobile screenshots
DEVICES="pixel:android-phone" STORE_LANG="en da de ..." pnpm -F mobile screenshots
python3 scripts/store-frames.py store-assets/iphone-6.5   # and iphone-duo, android-phone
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

The app's `zh` is Traditional Chinese, so it maps to the Traditional locales. `docs/mobile/store-listing.md` plans `zh-Hans`; no Simplified text exists.

## Copy files

`fastlane/copy/<lang>/`:

- `whats_new.txt`: release notes for both stores (Play limit 500, App Store 4000).
- `whats_new.app_store.txt`: App Store notes when they differ (en only today).
- `promotional_text.txt`: App Store, 170.
- `description.txt`: App Store description and Play full description, 4000.

## Still manual

- App Store Connect: attach the EAS build to the version, answer export compliance, submit for review, release. TestFlight "What to Test" is not set by this lane.
- Play Console: send the edit for review if managed publishing is on, promote alpha → production, roll out.

</details>
