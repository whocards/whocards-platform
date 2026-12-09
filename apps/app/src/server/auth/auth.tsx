import {drizzleAdapter} from '@better-auth/drizzle-adapter'
import {betterAuth} from 'better-auth'
import {magicLink, organization} from 'better-auth/plugins'
import {tanstackStartCookies} from 'better-auth/tanstack-start'
import {MagicLinkEmail, magicLinkSubject, magicLinkText} from '@whocards/emails'
import {sendEmail} from '@whocards/emails/resend'

import {db, schema} from '../db'
import {env} from '@whocards/env/app'
import {MAGIC_LINK_DISABLE_SIGNUP, knownUsersOnly} from './magic-link-policy'
import {translatorsOffOrganizationEndpoints} from './organization-policy'
import {roles} from './permissions'

const googleProvider =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET, disableSignUp: true}
    : undefined

// The Drizzle adapter looks up each model by the STRING key it's configured
// with below (e.g. `app_verification`, matching `verification: {modelName:
// 'app_verification'}`) — it indexes into this object by that exact string, not
// by matching our camelCase schema.ts export names. So this is an explicit,
// intentional map from adapter model-name -> our actual (camelCase) table
// export, not just `schema` re-exported verbatim.
const adapterSchema = {
  app_user: schema.appUser,
  app_session: schema.appSession,
  app_account: schema.appAccount,
  app_verification: schema.appVerification,
  app_organization: schema.appOrganization,
  app_member: schema.appMember,
  app_invitation: schema.appInvitation,
}

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: ['https://app.whocards.cc', 'https://whocards-app.netlify.app'],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: adapterSchema,
    usePlural: false,
  }),
  emailAndPassword: {enabled: false},
  ...(googleProvider ? {socialProviders: {google: googleProvider}} : {}),
  user: {modelName: 'app_user'},
  // The signed cookie carries the session for five minutes, so most requests skip the session query;
  // a revoked session or changed name shows after at most that long.
  session: {modelName: 'app_session', cookieCache: {enabled: true, maxAge: 5 * 60}},
  account: {modelName: 'app_account'},
  verification: {modelName: 'app_verification'},
  hooks: {before: translatorsOffOrganizationEndpoints},
  plugins: [
    magicLink({
      // Invite-only — see magic-link-policy.ts for exactly why this can't
      // lock out the seeded owner or anyone people.ts's invite already added.
      disableSignUp: MAGIC_LINK_DISABLE_SIGNUP,
      expiresIn: 60 * 15,
      sendMagicLink: knownUsersOnly(async ({email, url}) => {
        // Build-time flag: Netlify's function runtime doesn't set NODE_ENV, so a runtime check leaks links to prod logs.
        if (import.meta.env.DEV) {
          // oxlint-disable-next-line no-console -- deliberate dev-only sign-in log, not an error
          console.log(`[auth] magic link for ${email}: ${url}`)
        }
        await sendEmail({
          apiKey: env.RESEND_API_KEY,
          from: env.RESEND_FROM_EMAIL,
          to: email,
          subject: magicLinkSubject,
          html: <MagicLinkEmail url={url} />,
          text: magicLinkText({url}),
        })
      }),
    }),
    organization({
      schema: {
        organization: {modelName: 'app_organization'},
        member: {modelName: 'app_member'},
        invitation: {modelName: 'app_invitation'},
      },
      roles,
      // No self-serve org creation UI tonight — org(s) are provisioned by our own
      // server-side bootstrap (see server/auth/bootstrap.ts), not by end users.
      allowUserToCreateOrganization: false,
    }),
    // Must stay last: lets getSession in a server function refresh the session cookie cache.
    tanstackStartCookies(),
  ],
})
