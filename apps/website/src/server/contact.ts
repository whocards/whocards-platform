import {sendContactMessage} from '@whocards/emails/contact'
import type {z} from 'zod'
import {CONTACT_ABOUT} from '~constants/contact'
import {env} from '~env'
import {notifyIntake} from '~server/intake'
import {OFFERS} from '~constants/offers'
import type {contactMessageSchema, eventRequestSchema, offerInterestSchema} from '~utils/schemas'

// Not From hello@: that Google Group bounces mail sent From its own address.
const FROM = 'WhoCards forms <forms@whocards.cc>'
const INBOX = ['hello@whocards.cc', 'tamas@whocards.cc']

export const submitContact = (data: z.infer<typeof contactMessageSchema>, locals?: App.Locals) => {
  const message = {...data, about: CONTACT_ABOUT[data.about]}
  void notifyIntake('contact', message, locals)
  return sendContactMessage({
    apiKey: env.RESEND_API_KEY,
    from: FROM,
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
    from: FROM,
    to: INBOX,
    ...contact,
    about: 'Event request',
    subject: `Event request: ${event.replaceAll(/\s+/g, ' ')}`,
    form: 'whocards.cc/events',
    message: [...details, '', message].join('\n').trim(),
  })
}

export const submitOfferInterest = (
  {offer, email, note}: Omit<z.infer<typeof offerInterestSchema>, 'turnstileToken'>,
  price: number,
  locals?: App.Locals
) => {
  const {title} = OFFERS.find(({id}) => id === offer) ?? {title: offer}
  void notifyIntake('offer-interest', {email, offer, price: `${price} EUR`, message: note}, locals)
  return sendContactMessage({
    apiKey: env.RESEND_API_KEY,
    from: FROM,
    to: INBOX,
    name: email,
    email,
    about: 'Offer interest',
    subject: `Offer interest: ${title}`,
    form: 'whocards.cc offer button',
    message: [`Offer: ${title} (${offer}), ${price} EUR`, '', note ?? ''].join('\n').trim(),
  })
}
