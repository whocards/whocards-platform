import {z} from 'zod'

/** First-seen and last-seen calendar days plus a count, so return visits survive a fresh anonymous id. */
export const VISITS_KEY = 'whocards-visits'

const visitsSchema = z.object({first: z.string(), last: z.string(), count: z.number()})
export type VisitProps = {visit_number: number; days_since_last_visit?: number}

// corrupt or foreign data counts as no history, so the next write replaces it
const parseVisits = (raw: string | null) => {
  try {
    return raw ? visitsSchema.safeParse(JSON.parse(raw)).data : undefined
  } catch {
    return undefined
  }
}

const localDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** Counts a visit once per local calendar day; a private window or broken storage reports visit 1. */
export const recordVisit = (
  now = new Date(),
  // a getter, because reading `localStorage` itself throws when site data is blocked
  getStorage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage
): VisitProps => {
  try {
    const storage = getStorage()
    const today = localDay(now)
    const prev = parseVisits(storage.getItem(VISITS_KEY))
    if (!prev) {
      storage.setItem(VISITS_KEY, JSON.stringify({first: today, last: today, count: 1}))
      return {visit_number: 1}
    }
    const days = Math.max(0, daysBetween(prev.last, today))
    const count = days > 0 ? prev.count + 1 : prev.count
    storage.setItem(VISITS_KEY, JSON.stringify({...prev, last: today, count}))
    return {visit_number: count, days_since_last_visit: days}
  } catch {
    return {visit_number: 1}
  }
}
