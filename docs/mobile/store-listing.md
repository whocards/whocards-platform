# WhoCards: store settings set by hand

Listing text and release notes: [`apps/mobile/fastlane/copy/`](../../apps/mobile/fastlane/copy), uploaded by fastlane ([README](../../apps/mobile/fastlane/README.md)); support, marketing and privacy URLs are `CONSTANTS` in `apps/mobile/scripts/store-metadata.js`. What the stores have now: `pnpm -F mobile store:status`.
This file holds what neither covers: console-only fields, image sizes, and the privacy forms.

## Console-only fields

| Field                   | App Store                                                       | Google Play                                                 |
| ----------------------- | --------------------------------------------------------------- | ----------------------------------------------------------- |
| Category                | Social Networking; secondary Games → Party Games                | Social                                                      |
| Age / content rating    | 4+                                                              | Everyone (IARC questionnaire, re-run if the binary changes) |
| Support / contact email | hello@whocards.cc                                               | hello@whocards.cc                                           |
| Copyright               | 2025 owner's name; the LLC's name once it exists (January 2027) | n/a                                                         |
| Tags                    | n/a                                                             | Up to 5 from Play's fixed list, picked in the console       |

## Image sizes

- App Store screenshots: 6.5" slot 1284×2778 and iPhone Duo; how they are captured and framed: `apps/mobile/e2e/README.md` and the fastlane README.
- Play: phone screenshots 2–8, 320–3840 px, 16:9 to 9:16; feature graphic 1024×500 (`scripts/store-promo.py`).
- App icon: 1024×1024, no alpha, no rounded corners.

## App Privacy / Data Safety

Must match the Privacy Policy (whocards.cc/legal/pp) and the binary; re-check on every binary ([RELEASE.md](../RELEASE.md) step 9).

### Apple App Privacy

| Data type                               | Collected         | Linked to identity | Used for tracking |
| --------------------------------------- | ----------------- | ------------------ | ----------------- |
| Device ID (anonymous, app-generated)    | Yes               | No                 | No                |
| Product interaction (PostHog analytics) | Yes               | No                 | No                |
| Crash data / diagnostics                | Yes (via PostHog) | No                 | No                |

- **Tracking:** No. Don't tick "track users across apps or websites owned by other companies."
- **Data linked to you:** None; the anonymous Device id is not linked to a name, email or Apple ID.
- **NSUserTrackingUsageDescription:** not needed unless a tracking SDK is added; don't add the key.

### Google Play Data Safety

| Data type                                 | Collected | Shared | Encrypted in transit | User can request deletion    |
| ----------------------------------------- | --------- | ------ | -------------------- | ---------------------------- |
| App interactions (PostHog)                | Yes       | No     | Yes                  | No (aggregated)              |
| Device or other IDs (anonymous Device id) | Yes       | No     | Yes                  | Yes (by Device id via email) |

- **Cross-app tracking:** No.
- **Advertising ID (GAID):** not used; don't declare it.
- Device id: "required for the app to function". PostHog analytics: "optional, used to improve app performance".
