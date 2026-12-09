// Rendered and sent by hand to someone who asked about decks and went quiet.
import {EmailAction, EmailParagraph, EmailShell, EmailSignoff} from '../components'
import {deckCount, noteParagraphs} from './card-order-payment'

export type CardOrderFollowUpProps = Readonly<{
  name: string
  decks: number
  /** Total in EUR, shipping included. */
  total: number
  paymentUrl: string
  /** A personal line or two; separate paragraphs with a blank line. */
  note?: string
}>

export const cardOrderFollowUpSubject = 'Still want those WhoCards decks?'
export const cardOrderFollowUpPreview = (props: CardOrderFollowUpProps) =>
  `${deckCount(props.decks)}, ${props.total} EUR with shipping. The payment link still works.`

const action = 'Pay for my order'
const closing = 'Thanks,'

const body = ({name, decks, total, note}: CardOrderFollowUpProps) => [
  `Hi ${name},`,
  `A while ago you asked me about ${deckCount(decks)} of WhoCards. I can still send them, and the total is ${total} EUR, shipping included.`,
  'If you still want them, pay with the link below and I will post them from Hungary once it comes in.',
  ...noteParagraphs(note),
]
const noThanks =
  'If you have changed your mind, that is completely fine. Reply "no thanks" and I will not write about it again.'

export function CardOrderFollowUpEmail(props: CardOrderFollowUpProps) {
  return (
    <EmailShell preview={cardOrderFollowUpPreview(props)}>
      {body(props).map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={props.paymentUrl}>{action}</EmailAction>
      <EmailParagraph>{noThanks}</EmailParagraph>
      <EmailSignoff closing={closing} name="Avi" />
    </EmailShell>
  )
}

export function cardOrderFollowUpText(props: CardOrderFollowUpProps) {
  return `${body(props).join('\n\n')}

${action}: ${props.paymentUrl}

${noThanks}

${closing}
Avi`
}

CardOrderFollowUpEmail.PreviewProps = {
  name: 'Sam',
  decks: 2,
  total: 64,
  paymentUrl: 'https://example.test/pay',
  note: 'No rush at all, I just did not want your message to get lost.',
} satisfies CardOrderFollowUpProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default CardOrderFollowUpEmail
