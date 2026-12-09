import {logError} from '@whocards/observability'
import type {APIRoute} from 'astro'
import {Resend} from 'resend'
import {env} from '~env'
import {cronAuthError} from '~server/cron-auth'
import {sendWeeklyQuestion} from '~server/weekly-question'

export const prerender = false

export const POST: APIRoute = async ({request}) => {
  const denied = cronAuthError(request, env.STATS_REFRESH_SECRET)
  if (denied) return denied

  try {
    const result = await sendWeeklyQuestion({
      enabled: env.WEEKLY_QUESTION_SEND,
      context: env.CONTEXT,
      now: new Date(),
      broadcasts: new Resend(env.RESEND_API_KEY).broadcasts,
      segmentId: env.RESEND_SEGMENT_NEWSLETTER_ID,
      from: env.RESEND_FROM_EMAIL,
      origin: new URL(request.url).origin,
    })
    return Response.json(result)
  } catch (error) {
    logError('weekly question send failed', error, {route: '/api/newsletter/weekly-question'})
    return new Response('Send failed', {status: 500})
  }
}
