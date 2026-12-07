import {desc, eq} from 'drizzle-orm'
import {z} from 'zod'

import {db} from '../../db'
import {createTRPCRouter, roleProcedure} from '../trpc'

import {announcement} from '../../../../../website/src/server/db/schema'

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000

const SITE = 'https://whocards.cc'

// A site path or an https link; anything else (javascript:, //host, /\host) never reaches the banner.
const linkSchema = z
  .string()
  .trim()
  .refine(
    (url) =>
      url.startsWith('/')
        ? !url.startsWith('//') && URL.canParse(url, SITE) && new URL(url, SITE).origin === SITE
        : URL.canParse(url) && new URL(url).protocol === 'https:',
    {
      message: 'Use a site path like /app or an https:// link.',
    }
  )
  // Store links as the banner reads them (HTTPS://… becomes https://…).
  .transform((url) => (url.startsWith('/') ? url : new URL(url).href))

export const announcementInput = z
  .object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(200),
    ctaLabel: z.string().trim().min(1).max(30),
    url: linkSchema,
    utmCampaign: z
      .string()
      .trim()
      .max(60)
      .regex(/^[\w-]*$/, 'Use letters, numbers, - and _ in the UTM campaign.')
      .transform((campaign) => campaign || null),
    trackEvents: z.boolean(),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date().optional(),
  })
  .transform((input) => ({
    ...input,
    endsAt: input.endsAt ?? new Date(input.startsAt.getTime() + TWO_WEEKS_MS),
  }))
  .refine((input) => input.endsAt > input.startsAt, {
    message: 'The end date must be after the start date.',
    path: ['endsAt'],
  })

export const announcementsRouter = createTRPCRouter({
  list: roleProcedure('admin').query(() =>
    db.select().from(announcement).orderBy(desc(announcement.startsAt))
  ),

  create: roleProcedure('admin')
    .input(announcementInput)
    .mutation(async ({input}) => (await db.insert(announcement).values(input).returning())[0]),

  remove: roleProcedure('admin')
    .input(z.object({id: z.number().int()}))
    .mutation(({input}) => db.delete(announcement).where(eq(announcement.id, input.id))),
})
