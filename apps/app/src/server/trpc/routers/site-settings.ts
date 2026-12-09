import {TRPCError} from '@trpc/server'
import {eq} from 'drizzle-orm'
import {z} from 'zod'

import {db} from '../../db'
import {createTRPCRouter, roleProcedure} from '../trpc'

import {
  SITE_SETTINGS,
  SITE_SETTING_KEYS,
  isSiteSettingKey,
} from '../../../../../website/src/constants/site-settings'
import type {SiteSettingKey} from '../../../../../website/src/constants/site-settings'
import {siteSetting} from '../../../../../website/src/server/db/schema'

const keyInput = z.custom<SiteSettingKey>(isSiteSettingKey, {message: 'Unknown setting.'})

export const siteSettingsRouter = createTRPCRouter({
  list: roleProcedure('admin').query(async () => {
    const rows = new Map((await db.select().from(siteSetting)).map((row) => [row.key, row]))
    return SITE_SETTING_KEYS.map((key) => {
      const {schema, ...setting} = SITE_SETTINGS[key]
      const row = rows.get(key)
      const stored = row ? schema.safeParse(row.value) : undefined
      return {
        key,
        ...setting,
        // null means the website uses the default: nothing saved, or a saved value it can't read.
        value: stored?.success ? stored.data : null,
        updatedAt: row?.updatedAt ?? null,
        updatedBy: row?.updatedBy ?? null,
      }
    })
  }),

  set: roleProcedure('admin')
    .input(z.object({key: keyInput, value: z.unknown()}))
    .mutation(async ({ctx, input: {key, value}}) => {
      const parsed = SITE_SETTINGS[key].schema.safeParse(value)
      if (!parsed.success) {
        const message = parsed.error.issues.map((issue) => issue.message).join(' ')
        throw new TRPCError({code: 'BAD_REQUEST', message})
      }
      const row = {key, value: parsed.data, updatedAt: new Date(), updatedBy: ctx.user.email}
      await db
        .insert(siteSetting)
        .values(row)
        .onConflictDoUpdate({target: siteSetting.key, set: row})
    }),

  reset: roleProcedure('admin')
    .input(z.object({key: keyInput}))
    .mutation(({input}) => db.delete(siteSetting).where(eq(siteSetting.key, input.key))),
})
