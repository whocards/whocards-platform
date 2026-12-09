import {render} from '@react-email/render'
import {describe, expect, it} from 'vitest'

import {RESEND_UNSUBSCRIBE_URL, WeeklyQuestionEmail, weeklyQuestionText} from './weekly-question'

const props = {...WeeklyQuestionEmail.PreviewProps}

describe('WeeklyQuestionEmail', () => {
  it('renders the Question, the play link and an unsubscribe link Resend fills in', async () => {
    const html = await render(<WeeklyQuestionEmail {...props} />)
    expect(html).toContain('What is the most interesting thing you have learned recently?')
    expect(html).toContain(props.playUrl.replaceAll('&', '&amp;'))
    expect(html).toContain(`href="${RESEND_UNSUBSCRIBE_URL}"`)
  })

  it('provides a complete plain-text part', () => {
    const text = weeklyQuestionText(props)
    expect(text).toContain(props.question)
    expect(text).toContain(`Play it: ${props.playUrl}`)
    expect(text).toContain('reply with "unsubscribe"')
    expect(text).not.toContain('{{{')
  })
})
