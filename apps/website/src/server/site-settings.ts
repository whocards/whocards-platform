import {logWarn} from '@whocards/observability'
import {parseSiteSettings} from '~constants/site-settings'
import type {SiteSettings} from '~constants/site-settings'
import {db} from '~server/db'
import {siteSetting} from '~server/db/schema'

const CACHE_MS = 60_000
const TIMEOUT_MS = 2_000

type Rows = {key: string; value: unknown}[]

/** Settings from `query`, or every default when it fails or hangs (no table yet, database down). */
export const readSiteSettings = async (query: () => Promise<Rows>): Promise<SiteSettings> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('site settings read timed out')), TIMEOUT_MS)
    })
    return parseSiteSettings(await Promise.race([query(), timeout]))
  } catch (error) {
    logWarn('site-settings: read failed, using defaults', error)
    return parseSiteSettings([])
  } finally {
    clearTimeout(timer)
  }
}

let cached: {at: number; settings: Promise<SiteSettings>} | undefined

/** Cached per server instance, so a page view rarely costs a query; edits show within a minute. */
export const getSiteSettings = () => {
  if (!cached || Date.now() - cached.at > CACHE_MS) {
    cached = {
      at: Date.now(),
      settings: readSiteSettings(() =>
        db.select({key: siteSetting.key, value: siteSetting.value}).from(siteSetting)
      ),
    }
  }
  return cached.settings
}
