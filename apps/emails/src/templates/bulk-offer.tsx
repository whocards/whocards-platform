// Rendered and sent by hand to a past buyer who might want decks for a practice or group.
import {EmailAction, EmailParagraph, EmailShell, EmailSignoff} from '../components'
import {noteParagraphs} from './card-order-payment'

export type BulkOfferProps = Readonly<{
  name: string
  /** Prices in EUR per deck, shipping not included. */
  deckPrice: number
  volumeDeckPrice: number
  /** The number of decks the volume price starts from. */
  volumeFrom: number
  orderUrl: string
  /** A personal line or two; separate paragraphs with a blank line. */
  note?: string
}>

export const bulkOfferSubject = 'WhoCards decks for your group'
export const bulkOfferPreview = (props: BulkOfferProps) =>
  `${props.volumeDeckPrice} EUR a deck when you order ${props.volumeFrom} or more.`

const action = 'Order decks'
const closing = 'Thanks,'

const body = ({name, deckPrice, volumeDeckPrice, volumeFrom, note}: BulkOfferProps) => [
  `Hi ${name},`,
  'You ordered WhoCards a while ago, and I hope the decks have been getting some use.',
  'If you work with a practice, a team or a group and would like a deck for each person, larger orders cost less.',
  `One deck is ${deckPrice} EUR. From ${volumeFrom} decks it is ${volumeDeckPrice} EUR a deck, plus shipping.`,
  ...noteParagraphs(note),
]
const noReply = 'If this is not for you, no need to reply.'

export function BulkOfferEmail(props: BulkOfferProps) {
  return (
    <EmailShell preview={bulkOfferPreview(props)}>
      {body(props).map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={props.orderUrl}>{action}</EmailAction>
      <EmailParagraph>{noReply}</EmailParagraph>
      <EmailSignoff closing={closing} name="Avi" />
    </EmailShell>
  )
}

export function bulkOfferText(props: BulkOfferProps) {
  return `${body(props).join('\n\n')}

${action}: ${props.orderUrl}

${noReply}

${closing}
Avi`
}

BulkOfferEmail.PreviewProps = {
  name: 'Sam',
  deckPrice: 30,
  volumeDeckPrice: 25,
  volumeFrom: 5,
  orderUrl: 'https://example.test/order',
  note: 'I remember you mentioned your Thursday group. This might suit them.',
} satisfies BulkOfferProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default BulkOfferEmail
