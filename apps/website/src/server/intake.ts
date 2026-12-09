import {logError} from '@whocards/observability'
import {Resend} from 'resend'
import {env} from '~env'

export type IntakeKind =
  | 'contact'
  | 'card-request'
  | 'translator'
  | 'waitlist'
  | 'newsletter'
  | 'event-request'
  | 'offer-interest'

type FieldValue = string | number | boolean | null | undefined

export type IntakeFields = Readonly<
  {email: string; name?: string; link?: string; message?: string} & Record<string, FieldValue>
>

const oneLine = (value: string) => value.replaceAll(/\s+/g, ' ').trim()

export const intakeEmail = (
  kind: IntakeKind,
  {name, email, link, message, ...rest}: IntakeFields
) => {
  const lines = [['name', name], ['email', email], ...Object.entries(rest), ['link', link]]
    .map(([key, value]) => [key, oneLine(String(value ?? ''))])
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}: ${value}`)
  if (message?.trim()) lines.push(`message: ${message.trim()}`)
  return {
    subject: `[whocards] ${kind}: ${oneLine(name?.trim() ? name : email)}`,
    text: lines.join('\n'),
  }
}

const sendIntake = async (kind: IntakeKind, fields: IntakeFields) => {
  if (!env.INTAKE_EMAIL) return
  try {
    const {error} = await new Resend(env.RESEND_API_KEY).emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: env.INTAKE_EMAIL,
      ...intakeEmail(kind, fields),
    })
    if (error) logError(`intake: ${kind} resend error`, error)
  } catch (error) {
    logError(`intake: ${kind} send threw`, error)
  }
}

// Never rejects; waitUntil keeps the Netlify function alive until the send settles.
export const notifyIntake = (
  kind: IntakeKind,
  fields: IntakeFields,
  locals?: App.Locals
): Promise<void> => {
  const sent = sendIntake(kind, fields)
  locals?.netlify?.context.waitUntil(sent)
  return sent
}
