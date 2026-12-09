import {logError} from '@whocards/observability'
import type {APIRoute} from 'astro'
import {env} from '~env'
import {cronAuthError} from '~server/cron-auth'
import {refreshStatsSnapshot} from '~server/stats'

export const prerender = false

export const POST: APIRoute = async ({request}) => {
  const denied = cronAuthError(request, env.STATS_REFRESH_SECRET)
  if (denied) return denied

  try {
    const snapshot = await refreshStatsSnapshot()
    return Response.json({generatedAt: snapshot.generatedAt})
  } catch (error) {
    logError('stats refresh failed', error, {route: '/api/stats/refresh'})
    return new Response('Refresh failed', {status: 500})
  }
}
