import type {APIRoute} from 'astro'
import {z} from 'zod'
import {env} from '~env'
import {newsletterConfirmationEmail} from '~server/app-waitlist'
import {CONSENT_SOURCE, normalizeEmail} from '~server/consent'
import {startDoubleOptIn} from '~server/double-opt-in'
import {notifyIntake} from '~server/intake'
import {TURNSTILE_ACTION, turnstileMessageFor, verifyTurnstile} from '~server/turnstile'

export const prerender = false

const schema = z.object({
  email: z.string().trim().max(254).email(),
  turnstileToken: z.string().default(''),
  source: z.enum(['footer', 'play']).default('footer'),
})

const SOURCES = {footer: CONSENT_SOURCE.footer, play: CONSENT_SOURCE.playEmailAsk} as const

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

export const POST: APIRoute = async ({request, clientAddress, url, locals}) => {
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return json({message: 'Please enter a valid email address.'}, 400)
  }

  const turnstile = await verifyTurnstile(parsed.data.turnstileToken, env.TURNSTILE_SECRET_KEY, {
    action: TURNSTILE_ACTION.newsletter,
    hostname: url.hostname,
    remoteip: clientAddress,
  })
  if (!turnstile.ok) {
    return json({message: turnstileMessageFor(turnstile.reason)}, 403)
  }

  const email = normalizeEmail(parsed.data.email)
  const response = await startDoubleOptIn({
    consent: {email, consentType: 'newsletter', consentSource: SOURCES[parsed.data.source]},
    origin: url.origin,
    confirmationEmail: newsletterConfirmationEmail,
    caller: 'newsletter-subscribe',
  })
  if (response.ok) void notifyIntake('newsletter', {email}, locals)
  return response
}
