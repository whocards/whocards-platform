import {sendContactMessage} from '@whocards/emails/contact'
import type {z} from 'zod'
import {CONTACT_ABOUT} from '~constants/contact'
import {env} from '~env'
import {notifyIntake} from '~server/intake'
import type {contactMessageSchema, eventRequestSchema} from '~utils/schemas'

// Not hello@: that Google Group bounces mail sent From its own address via Resend.
const INBOX = 'avi@whocards.cc'

export const submitContact = (data: z.infer<typeof contactMessageSchema>, locals?: App.Locals) => {
  const message = {...data, about: CONTACT_ABOUT[data.about]}
  void notifyIntake('contact', message, locals)
  return sendContactMessage({
    apiKey: env.RESEND_API_KEY,
    from: env.RESEND_FROM_EMAIL,
    to: INBOX,
    ...message,
  })
}

export const submitEventRequest = (
  data: z.infer<typeof eventRequestSchema>,
  locals?: App.Locals
) => {
  void notifyIntake('event-request', data, locals)
  const {organization, event, date, attendance, message, ...contact} = data
  const details = [
    ['Organisation', organization],
    ['Event', event],
    ['Date', date],
    ['Attendance', attendance],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`)
  return sendContactMessage({
    apiKey: env.RESEND_API_KEY,
    from: env.RESEND_FROM_EMAIL,
    to: INBOX,
    ...contact,
    about: 'Event request',
    subject: `Event request: ${event.replaceAll(/\s+/g, ' ')}`,
    form: 'whocards.cc/events',
    message: [...details, '', message].join('\n').trim(),
  })
}
