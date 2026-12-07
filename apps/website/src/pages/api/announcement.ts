import type {APIRoute} from 'astro'
import {and, desc, gt, lte} from 'drizzle-orm'
import {db, schema} from '~server/db'

// The site is static, so the banner is fetched by the page and cached here at the CDN.
export const prerender = false

const {announcement} = schema

export const GET: APIRoute = async () => {
  const now = new Date()
  const [current] = await db
    .select({
      id: announcement.id,
      title: announcement.title,
      description: announcement.description,
      ctaLabel: announcement.ctaLabel,
      url: announcement.url,
      utmCampaign: announcement.utmCampaign,
      trackEvents: announcement.trackEvents,
    })
    .from(announcement)
    .where(and(lte(announcement.startsAt, now), gt(announcement.endsAt, now)))
    .orderBy(desc(announcement.startsAt))
    .limit(1)

  return new Response(JSON.stringify(current ?? null), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=60',
      // Netlify's edge ignores s-maxage, so the CDN TTL goes in Netlify-CDN-Cache-Control.
      'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
    },
  })
}
