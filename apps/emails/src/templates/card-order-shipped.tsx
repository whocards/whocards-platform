// Rendered and sent by hand once a Card order is posted; nothing sends it automatically.
import {EmailLink, EmailParagraph, EmailShell, EmailSignoff} from '../components'
import {deckCount, noteParagraphs} from './card-order-payment'

export type CardOrderShippedProps = Readonly<{
  name: string
  decks: number
  trackingUrl?: string
  /** A personal line or two; separate paragraphs with a blank line. */
  note?: string
}>

export const cardOrderShippedSubject = 'Your WhoCards decks are on their way'
export const cardOrderShippedPreview = (props: CardOrderShippedProps) =>
  `${deckCount(props.decks)}, posted from Hungary.`

const closing = 'Thanks again,'
const tracking = 'You can follow the parcel here'

const body = ({name, decks}: CardOrderShippedProps) => [
  `Hi ${name},`,
  `Your order is in the post: ${deckCount(decks)}, sent from Hungary.`,
  'Post within the EU usually takes about a week. Further away it is more like two to three weeks, sometimes longer if customs holds it for a while.',
]
const after = 'If nothing has arrived by then, reply to this email and I will look into it.'

export function CardOrderShippedEmail(props: CardOrderShippedProps) {
  return (
    <EmailShell preview={cardOrderShippedPreview(props)}>
      {body(props).map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      {props.trackingUrl && (
        <EmailParagraph>
          <EmailLink href={props.trackingUrl}>{tracking}</EmailLink>.
        </EmailParagraph>
      )}
      <EmailParagraph>{after}</EmailParagraph>
      {noteParagraphs(props.note).map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailSignoff closing={closing} name="Avi" />
    </EmailShell>
  )
}

export function cardOrderShippedText(props: CardOrderShippedProps) {
  const track = props.trackingUrl ? `${tracking}: ${props.trackingUrl}\n\n` : ''
  return `${body(props).join('\n\n')}

${track}${[after, ...noteParagraphs(props.note)].join('\n\n')}

${closing}
Avi`
}

CardOrderShippedEmail.PreviewProps = {
  name: 'Sam',
  decks: 3,
  trackingUrl: 'https://example.test/track/abc',
  note: 'I put a few extra Cards in the box for you.',
} satisfies CardOrderShippedProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default CardOrderShippedEmail
