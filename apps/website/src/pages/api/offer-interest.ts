import {logError} from '@whocards/observability'
import type {APIRoute} from 'astro'
import {OFFERS} from '~constants/offers'
import {env} from '~env'
import {submitOfferInterest} from '~server/contact'
import {getSiteSettings} from '~server/site-settings'
import {TURNSTILE_ACTION, turnstileMessageFor, verifyTurnstile} from '~server/turnstile'
import {offerInterestSchema} from '~utils/schemas'

export const prerender = false

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

export const POST: APIRoute = async ({request, clientAddress, url, locals}) => {
  const parsed = offerInterestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return json({message: 'Please enter a valid email address.'}, 400)

  const turnstile = await verifyTurnstile(parsed.data.turnstileToken, env.TURNSTILE_SECRET_KEY, {
    action: TURNSTILE_ACTION.offerInterest,
    hostname: url.hostname,
    remoteip: clientAddress,
  })
  if (!turnstile.ok) return json({message: turnstileMessageFor(turnstile.reason)}, 403)

  const offer = OFFERS.find(({id}) => id === parsed.data.offer)
  const setting = offer && (await getSiteSettings())[offer.setting]
  if (!setting?.enabled) return json({message: 'This offer is not open right now.'}, 404)

  const {error} = await submitOfferInterest(parsed.data, setting.price, locals)
  if (error) {
    logError('offer interest: resend error', error)
    return json({message: "We couldn't send that just now. Please try again."}, 502)
  }
  return json({message: "Thanks. We'll email you when it's ready."}, 200)
}
