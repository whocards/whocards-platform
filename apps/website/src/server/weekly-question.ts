import {pool, questionOfTheWeek} from '@whocards/decks'
import {
  renderWeeklyQuestion,
  weeklyQuestionPreview,
  weeklyQuestionSubject,
  weeklyQuestionText,
} from '@whocards/emails'
import type {Resend} from 'resend'

export type WeeklyQuestionResult =
  | {status: 'off'}
  | {status: 'already_sent'; name: string}
  | {status: 'sent'; name: string; broadcastId: string}

type Broadcasts = Pick<Resend['broadcasts'], 'list' | 'create' | 'send' | 'remove'>
type Listed = {id: string; name: string; status: string; created_at: string}

export const weeklyQuestionPlayUrl = (origin: string, questionId: string) =>
  `${origin}/play?lang=en&q=${encodeURIComponent(questionId)}&utm_source=newsletter&utm_medium=email&utm_campaign=weekly-question`

/** Every Broadcast with this name, paging to the end; throws rather than answer from a partial list. */
async function broadcastsNamed(broadcasts: Broadcasts, name: string): Promise<Listed[]> {
  const found: Listed[] = []
  let after: string | undefined
  for (;;) {
    const page = await broadcasts.list(after ? {limit: 100, after} : {limit: 100})
    if (page.error) throw new Error(`weekly-question: list failed: ${page.error.message}`)
    found.push(...page.data.data.filter((b) => b.name === name))
    after = page.data.data.at(-1)?.id
    if (!page.data.has_more) return found
    if (!after) throw new Error('weekly-question: list says has_more but returned no cursor')
  }
}

/**
 * Send this week's Question as one Resend Broadcast to the newsletter segment, which holds only
 * confirmed, still-subscribed consents; Resend skips contacts that unsubscribed or are suppressed.
 * English only: newsletter consents carry no language yet.
 *
 * Resend has no idempotency key for Broadcasts, so a run creates a draft, then sends it only if no
 * Broadcast of that name has left draft and its draft is the oldest one; any other run yields.
 */
export async function sendWeeklyQuestion({
  enabled,
  context,
  now,
  broadcasts,
  segmentId,
  from,
  origin,
}: {
  enabled: boolean
  context: string | undefined
  now: Date
  broadcasts: Broadcasts
  segmentId: string
  from: string
  origin: string
}): Promise<WeeklyQuestionResult> {
  if (!enabled || context !== 'production') return {status: 'off'}

  const {id, week} = questionOfTheWeek(now)
  const name = `weekly-question-${week}`
  if ((await broadcastsNamed(broadcasts, name)).some((b) => b.status !== 'draft')) {
    return {status: 'already_sent', name}
  }

  const question = pool[id]?.en
  if (!question) throw new Error(`weekly-question: question ${id} has no English text`)
  const props = {question, playUrl: weeklyQuestionPlayUrl(origin, id)}
  const draft = await broadcasts.create({
    name,
    segmentId,
    from,
    subject: weeklyQuestionSubject,
    previewText: weeklyQuestionPreview,
    html: await renderWeeklyQuestion(props),
    text: weeklyQuestionText(props),
  })
  if (draft.error) throw new Error(`weekly-question: create failed: ${draft.error.message}`)
  const mine = draft.data.id

  // A run that drafts later always sees an earlier draft here, so exactly one run is oldest.
  // shortcut: a draft left by a crashed run blocks that week (fails closed); delete it in Resend to retry.
  let named: Listed[]
  try {
    named = await broadcastsNamed(broadcasts, name)
  } catch (error) {
    await broadcasts.remove(mine)
    throw error
  }
  const [oldest] = named.toSorted(
    (a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
  )
  if (oldest?.id !== mine || named.some((b) => b.status !== 'draft')) {
    await broadcasts.remove(mine)
    return {status: 'already_sent', name}
  }

  const sent = await broadcasts.send(mine)
  if (sent.error) throw new Error(`weekly-question: send failed: ${sent.error.message}`)
  return {status: 'sent', name, broadcastId: mine}
}
