import {timingSafeEqual} from 'node:crypto'

// Enforced here, not in the env schema, so a short secret disables the cron routes instead of the whole site.
const MIN_SECRET_LENGTH = 16

/** The response a scheduled-function route must return instead of running, or null when the caller may run it. */
export const cronAuthError = (request: Request, secret: string | undefined): Response | null => {
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    return new Response('STATS_REFRESH_SECRET is not set', {status: 503})
  }
  const presented = Buffer.from(
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  )
  const expected = Buffer.from(secret)
  const ok = presented.length === expected.length && timingSafeEqual(presented, expected)
  return ok ? null : new Response('Unauthorized', {status: 401})
}
