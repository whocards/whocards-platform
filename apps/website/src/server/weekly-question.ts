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

export const weeklyQuestionPlayUrl = (origin: string, questionId: string) =>
  `${origin}/play?lang=en&q=${encodeURIComponent(questionId)}&utm_source=newsletter&utm_medium=email&utm_campaign=weekly-question`

/**
 * Send this week's Question as one Resend Broadcast to the newsletter segment, which holds only
 * confirmed, still-subscribed consents; Resend adds the one-click unsubscribe and skips suppressed contacts.
 * English only: newsletter consents carry no language yet.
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
  broadcasts: Pick<Resend['broadcasts'], 'list' | 'create'>
  segmentId: string
  from: string
  origin: string
}): Promise<WeeklyQuestionResult> {
  if (!enabled || context !== 'production') return {status: 'off'}

  const {id, week} = questionOfTheWeek(now)
  const name = `weekly-question-${week}`

  // shortcut: checks the newest 100 Broadcasts only and is not atomic; fine for one weekly cron run.
  const listed = await broadcasts.list({limit: 100})
  if (listed.error) throw new Error(`weekly-question: list failed: ${listed.error.message}`)
  if (listed.data.data.some((b) => b.name === name)) return {status: 'already_sent', name}

  const props = {question: pool[id]?.en ?? '', playUrl: weeklyQuestionPlayUrl(origin, id)}
  if (!props.question) throw new Error(`weekly-question: question ${id} has no English text`)
  const created = await broadcasts.create({
    name,
    segmentId,
    from,
    subject: weeklyQuestionSubject,
    previewText: weeklyQuestionPreview,
    html: await renderWeeklyQuestion(props),
    text: weeklyQuestionText(props),
    send: true,
  })
  if (created.error) throw new Error(`weekly-question: create failed: ${created.error.message}`)
  return {status: 'sent', name, broadcastId: created.data.id}
}
