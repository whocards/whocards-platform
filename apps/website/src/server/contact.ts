import {sendContactMessage} from '@whocards/emails/contact'
import type {z} from 'zod'
import {CONTACT_ABOUT} from '~constants/contact'
import {env} from '~env'
import {notifyIntake} from '~server/intake'
import type {contactMessageSchema} from '~utils/schemas'

/** /contact's send: the hello@ copy, plus the intake email, which goes out even when hello@ fails. */
export const submitContact = (data: z.infer<typeof contactMessageSchema>, locals?: App.Locals) => {
  const message = {...data, about: CONTACT_ABOUT[data.about]}
  void notifyIntake('contact', message, locals)
  return sendContactMessage({
    apiKey: env.RESEND_API_KEY,
    from: env.RESEND_FROM_EMAIL,
    to: 'hello@whocards.cc',
    ...message,
  })
}
