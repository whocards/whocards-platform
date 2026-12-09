import {z} from 'zod'
import {CONTACT_ABOUT_KEYS, contactPlatformFrom, contactVersionFrom} from '~constants/contact'
import countries from '~data/countries.json'
import {OFFER_IDS} from '~constants/offers'

export const thankYouFormSchema = z.object({
  privacy: z.literal('on', {error: 'Field is required'}).transform((val) => val === 'on'),
  newsletter: z.preprocess((val) => !!val && val === 'on', z.boolean()).optional(),
})

export const countryString = z.string().transform((val, ctx) => {
  const country = countries.find((c) => c.name === val || c.code === val)
  if (!country) {
    ctx.addIssue({
      code: 'custom',
      message: 'A valid Country is required',
    })

    return z.NEVER
  }

  return country.code
})

// General support/contact form (used by /contact — the App Store support URL).
// Separate from cardRequestSchema so the two forms evolve independently.
export const contactMessageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, {message: 'Name is required'})
    .max(100, {message: 'Name must be 100 characters or fewer'}),
  email: z
    .string()
    .trim()
    .email({message: 'A valid email is required'})
    .max(254, {message: 'Email must be 254 characters or fewer'}),
  message: z
    .string()
    .trim()
    .min(10, {message: 'Message must be at least 10 characters'})
    .max(2000, {message: 'Message must be 2000 characters or fewer'}),
  about: z.enum(CONTACT_ABOUT_KEYS).catch('general'),
  // Set by the app's Send feedback link; anything but a known value is dropped.
  platform: z.string().optional().transform(contactPlatformFrom),
  version: z.string().optional().transform(contactVersionFrom),
})
// Note: the Cloudflare Turnstile token (`cf-turnstile-response`) is intentionally
// NOT part of this schema — it's verified server-side before parsing (see
// ~server/turnstile), and zod strips the unknown key from the parsed message.

export const cardRequestSchema = thankYouFormSchema.extend({
  name: z.string().min(2, {message: 'Field is required'}),
  email: z.string().email({message: 'A valid email is required'}),
  quantity: z.coerce.number().int().min(1, {message: 'At least 1 deck is required'}),
  organization: z.string().optional().default(''),
  phone: z.string().regex(/^[\d\s()+-.]+$/, {message: 'Invalid phone number'}),
  address: z.string().min(1, {message: 'Field is required'}),
  address2: z.string().optional().default(''),
  zip: z.string().min(1, {message: 'Field is required'}),
  city: z.string().min(1, {message: 'Field is required'}),
  region: z.string().optional().default(''),
  country: countryString,
  message: z.string().optional().default(''),
})

const optionalText = (max: number) => z.string().trim().max(max).optional().default('')

export const offerInterestSchema = z.object({
  offer: z.enum(OFFER_IDS),
  email: contactMessageSchema.shape.email,
  note: optionalText(1000),
  turnstileToken: z.string().default(''),
})

export const eventRequestSchema = contactMessageSchema.pick({name: true, email: true}).extend({
  organization: optionalText(200),
  event: z
    .string()
    .trim()
    .min(2, {message: 'Event name is required'})
    .max(200, {message: 'Event name must be 200 characters or fewer'}),
  date: optionalText(100),
  attendance: optionalText(100),
  message: optionalText(2000),
})
