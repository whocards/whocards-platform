import type {Config} from '@netlify/functions'

// Only the schedule lives here; /api/newsletter/weekly-question does the work and re-checks the flag and context.
export default async () => {
  if (process.env.WEEKLY_QUESTION_SEND !== 'true') {
    console.log('weekly-question: WEEKLY_QUESTION_SEND is off, skipping')
    return
  }
  const secret = process.env.STATS_REFRESH_SECRET
  if (!secret) {
    console.warn('weekly-question: STATS_REFRESH_SECRET is not set, skipping')
    return
  }
  const response = await fetch(`${process.env.URL}/api/newsletter/weekly-question`, {
    method: 'POST',
    headers: {authorization: `Bearer ${secret}`},
  })
  if (!response.ok) throw new Error(`weekly-question: ${response.status} ${await response.text()}`)
  console.log('weekly-question:', await response.text())
}

// Thursdays 12:00 UTC: a proposal for the owner to confirm.
export const config: Config = {schedule: '0 12 * * 4'}
