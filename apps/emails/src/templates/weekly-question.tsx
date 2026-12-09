import {Text} from '@react-email/components'
import {render} from '@react-email/render'

import {emailBrand} from '../brand'
import {
  BrandCard,
  EmailAction,
  EmailAside,
  EmailAsideText,
  EmailLink,
  EmailParagraph,
  EmailShell,
  EmailSignoff,
} from '../components'

export type WeeklyQuestionProps = Readonly<{question: string; playUrl: string}>

/** Resend fills this per recipient in a Broadcast's HTML; its docs promise nothing for the text part. */
export const RESEND_UNSUBSCRIBE_URL = '{{{RESEND_UNSUBSCRIBE_URL}}}'

export const weeklyQuestionSubject = 'This week’s question'
export const weeklyQuestionPreview =
  'One question for this week. Ask someone, then answer it yourself.'
const intro = 'Here is this week’s question. Ask someone tonight, then answer it yourself.'
const action = 'Play it'
const closing = 'See you past the small talk,'

export function WeeklyQuestionEmail({question, playUrl}: WeeklyQuestionProps) {
  return (
    <EmailShell preview={weeklyQuestionPreview}>
      <EmailParagraph>{intro}</EmailParagraph>
      <BrandCard>
        <Text style={questionText}>{question}</Text>
      </BrandCard>
      <EmailAction href={playUrl}>{action}</EmailAction>
      <EmailSignoff closing={closing} name="Avi & Tamas" />
      <EmailAside>
        <EmailAsideText>
          You get this because you signed up for WhoCards emails.{' '}
          <EmailLink href={RESEND_UNSUBSCRIBE_URL}>Unsubscribe</EmailLink>
        </EmailAsideText>
      </EmailAside>
    </EmailShell>
  )
}

export function weeklyQuestionText({question, playUrl}: WeeklyQuestionProps) {
  return `${intro}

${question}

${action}: ${playUrl}

${closing}
Avi & Tamas

---
You get this because you signed up for WhoCards emails.
To stop them, reply with "unsubscribe".`
}

const questionText = {
  color: emailBrand.colors.ink,
  fontFamily: emailBrand.fonts.title,
  fontSize: '24px',
  fontWeight: 700,
  lineHeight: '32px',
  margin: 0,
  whiteSpace: 'pre-line' as const,
}

WeeklyQuestionEmail.PreviewProps = {
  question:
    'What is the most interesting thing you have learned recently?\n\n(about yourself or in general)',
  playUrl:
    'https://whocards.cc/play?lang=en&q=1&utm_source=newsletter&utm_medium=email&utm_campaign=weekly-question',
} satisfies WeeklyQuestionProps

// oxlint-disable-next-line import/no-default-export -- required by React Email template discovery
export default WeeklyQuestionEmail

/** The HTML Resend sends as the Broadcast body. */
export const renderWeeklyQuestion = (props: WeeklyQuestionProps): Promise<string> =>
  render(<WeeklyQuestionEmail {...props} />)
