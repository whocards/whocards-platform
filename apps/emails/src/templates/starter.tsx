// Copy this file to start a new email. Hero: `pnpm email:hero <name> --card "<Question>"`.
import {
  EmailAction,
  EmailAside,
  EmailAsideText,
  EmailLink,
  EmailParagraph,
  EmailShell,
  EmailSignoff,
} from '../components'

export type StarterProps = Readonly<{actionUrl: string; detailUrl: string}>

export const starterSubject = 'A question, not a headline'
export const starterPreview = 'One line that finishes the subject. Under 90 characters.'
const heading = 'What would you ask the reader?'

const body = [
  'Say why you are writing in one or two sentences. One email, one ask.',
  'Add only what helps the reader decide or act.',
]
const action = 'Verb the thing'
const closing = 'Thanks,'

export function StarterEmail({actionUrl, detailUrl}: StarterProps) {
  return (
    <EmailShell
      hero={{file: 'starter-hero.png', alt: heading, height: 360}}
      preview={starterPreview}
    >
      {body.map((line) => (
        <EmailParagraph key={line}>{line}</EmailParagraph>
      ))}
      <EmailAction href={actionUrl}>{action}</EmailAction>
      <EmailSignoff closing={closing} name="Avi" />
      <EmailAside title="Optional detail">
        <EmailAsideText>
          Steps or fine print go here, with a{' '}
          <EmailLink href={detailUrl}>descriptive link</EmailLink>.
        </EmailAsideText>
      </EmailAside>
    </EmailShell>
  )
}

export function starterText({actionUrl, detailUrl}: StarterProps) {
  return `${heading}

${body.join('\n\n')}

${action}: ${actionUrl}

${closing}
Avi

---
Optional detail
Steps or fine print go here: ${detailUrl}`
}

StarterEmail.PreviewProps = {
  actionUrl: 'https://whocards.cc',
  detailUrl: 'https://whocards.cc/contact',
} satisfies StarterProps
