// Rendered and sent by hand for each Card order; nothing sends it automatically.
import {EmailAction, EmailParagraph, EmailShell, EmailSignoff} from '../components'

export type CardOrderPaymentProps = Readonly<{
  name: string
  decks: number
  /** Total in EUR, shipping included. */
  total: number
  paymentUrl: string
  /** A personal line or two; separate paragraphs with a blank line. */
  note?: string
}>

export const deckCount = (decks: number) => (decks === 1 ? '1 deck' : `${decks} decks`)

/** A hand-written note as paragraphs, empty when there is none. */
export const noteParagraphs = (note?: string) =>
  (note ?? '')
    .split(/\n\s*\n/)
    .map((line) => line.trim())
    .filter(Boolean)

export const cardOrderPaymentSubject = 'Your WhoCards order: payment link'
export const cardOrderPaymentPreview = (props: CardOrderPaymentProps) =>
  `${deckCount(props.decks)}, ${props.total} EUR with shipping. Your decks ship once it is paid.`

const action = 'Pay for my order'
const closing = 'Thanks,'

const body = ({name, decks, total, note}: CardOrderPaymentProps) => [
  `Hi ${name},`,
  `Thanks for ordering WhoCards. Your order is ${deckCount(decks)}, and the total is ${total} EUR, shipping included.`,
  'Pay with the link below. We post your decks from Hungary as soon as the payment comes in.',
  ...noteParagraphs(note),
]

export function CardOrderPaymentEmail(props: CardOrderPaymentProps) {
  return (
    <EmailShell preview={cardOrderPaymentPreview(props)}>
      {body(props).map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={props.paymentUrl}>{action}</EmailAction>
      <EmailSignoff closing={closing} name="Avi" />
    </EmailShell>
  )
}

export function cardOrderPaymentText(props: CardOrderPaymentProps) {
  return `${body(props).join('\n\n')}

${action}: ${props.paymentUrl}

${closing}
Avi`
}

CardOrderPaymentEmail.PreviewProps = {
  name: 'Sam',
  decks: 5,
  total: 118,
  paymentUrl: 'https://example.test/pay',
  note: 'Sorry for the slow reply, the last few weeks got away from me.',
} satisfies CardOrderPaymentProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default CardOrderPaymentEmail
