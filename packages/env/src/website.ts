import {createEnv} from '@t3-oss/env-core'
import {z} from 'zod'

import {dbSchema} from './core'
import {resendConsentSchema, resendSchema} from './resend'

/** WEEKLY_QUESTION_SEND, shared with the scheduled function so both read the flag the same way. */
export const weeklyQuestionSendSchema = z.stringbool().default(false)

type RuntimeEnv = Record<string, string | boolean | number | undefined>

/** apps/website. Takes Astro's `import.meta.env`, which only the app's own Vite build can supply. */
export function createWebsiteEnv(runtimeEnv: RuntimeEnv) {
  return createEnv({
    server: {
      ...dbSchema,
      ...resendSchema,
      ...resendConsentSchema,
      CONTEXT: z.string().optional(),
      CONTACTS_SHEET_URL: z.string().min(1),
      // Avi's intake inbox: each form submission emails it one line per field. Unset sends nothing.
      INTAKE_EMAIL: z.email().optional(),
      // Android Closed Test links used by /android-testers and tester lifecycle emails.
      ANDROID_TESTER_SIGNUP_URL: z.url().optional(),
      ANDROID_TESTER_GROUP_URL: z.url().optional(),
      ANDROID_TESTER_OPT_IN_URL: z.url().optional(),
      ANDROID_TESTER_FEEDBACK_URL: z.url().optional(),
      // Required, dev included, so bot protection on the forms can't silently drop.
      TURNSTILE_SECRET_KEY: z.string().min(1),
      // Workshop game transcription; unset: dev/preview fake it, production answers 503.
      OPENAI_API_KEY: z.string().optional(),
      // Builds below this x.y.z show the update screen; unset or 0.0.0 turns the gate off.
      MOBILE_MIN_VERSION: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/)
        .optional(),
      // Public stats page; each store source is skipped while its creds are unset. Setup: docs/STATS-ENV.md
      APP_STORE_CONNECT_KEY_ID: z.string().optional(),
      APP_STORE_CONNECT_ISSUER_ID: z.string().optional(),
      APP_STORE_CONNECT_PRIVATE_KEY: z.string().optional(),
      APP_STORE_CONNECT_VENDOR_NUMBER: z.string().optional(),
      GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: z.string().optional(),
      GOOGLE_PLAY_REPORTS_BUCKET: z.string().optional(),
      // Bearer token the scheduled functions present to /api/stats/refresh and /api/newsletter/weekly-question.
      STATS_REFRESH_SECRET: z.string().optional(),
      // The weekly Question email to the newsletter segment; off unless set, and production only.
      WEEKLY_QUESTION_SEND: weeklyQuestionSendSchema,
    },
    clientPrefix: 'PUBLIC_',
    client: {
      PUBLIC_POSTHOG_KEY: z.string().optional(),
      PUBLIC_POSTHOG_HOST: z.url().default('https://who.whocards.cc'),
      PUBLIC_POSTHOG_UI_HOST: z.url().default('https://eu.posthog.com'),
      // Per-store switches: /app offers a real download for a launched store and
      // routes the other into its closed test (Android: /android-testers).
      PUBLIC_APP_IOS_LAUNCHED: z.stringbool().default(true),
      PUBLIC_APP_ANDROID_LAUNCHED: z.stringbool().default(false),
      // Use Cloudflare's always-pass test keys locally.
      PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1),
      // The support platform's page. Unset hides /support and every link to it.
      PUBLIC_SUPPORT_URL: z.url({protocol: /^https$/}).optional(),
    },
    runtimeEnv,
    emptyStringAsUndefined: true,
  })
}
