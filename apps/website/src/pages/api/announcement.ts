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
      endsAt: announcement.endsAt,
    })
    .from(announcement)
    .where(and(lte(announcement.startsAt, now), gt(announcement.endsAt, now)))
    .orderBy(desc(announcement.startsAt))
    .limit(1)

  if (!current) return respond(null, 300)
  const {endsAt, ...banner} = current
  // Never cache a banner past its end.
  return respond(banner, Math.min(300, Math.floor((endsAt.getTime() - now.getTime()) / 1000)))
}

const respond = (body: unknown, cdnSeconds: number) =>
  new Response(JSON.stringify(body), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${Math.min(60, cdnSeconds)}`,
      // Netlify's edge ignores s-maxage, so the CDN TTL goes in Netlify-CDN-Cache-Control.
      'Netlify-CDN-Cache-Control': `public, max-age=${cdnSeconds}`,
    },
  })
