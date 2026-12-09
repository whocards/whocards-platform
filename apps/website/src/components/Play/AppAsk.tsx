import {EVENTS, track} from '@whocards/observability/events'
import {appAsk} from './asks'
import type {AppAskTarget} from './asks'

export type AppAskProps = {
  deckId: string
  questionCount: number
  target: AppAskTarget
  onClose: () => void
}

/** Web Play's get-the-app ask (issue #435): the same small panel as the email ask, never over the Card. */
export const AppAsk = ({deckId, questionCount, target, onClose}: AppAskProps) => {
  const props = {deck_id: deckId, platform: target.platform, question_count: questionCount}

  const decline = () => {
    appAsk.recordDecline()
    track({name: EVENTS.APP_ASK_DECLINED, props})
    onClose()
  }

  const open = () => {
    appAsk.recordDone()
    track({name: EVENTS.APP_ASK_CLICKED, props})
    onClose()
  }

  return (
    <aside
      aria-labelledby='app-ask-title'
      className='fixed inset-x-4 bottom-20 z-10 mx-auto flex max-w-sm flex-col gap-3 rounded-2xl border border-white/10 bg-darker p-4 text-white shadow-xl motion-safe:animate-[ask-in_300ms_ease-out]'
    >
      <h2 id='app-ask-title' className='font-semibold'>
        {target.joinTest
          ? 'WhoCards for Android is in testing. Want to try it first?'
          : 'Keep playing in the WhoCards app.'}
      </h2>
      <div className='flex items-center justify-between gap-3'>
        <a
          href={target.href}
          target='_blank'
          rel='noopener'
          onClick={open}
          className='inline-flex min-h-11 items-center rounded-full bg-yellow-400 px-4 font-semibold text-darker hover:bg-yellow-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light'
        >
          {target.joinTest ? 'Join the Android test' : 'Get the app'}
        </a>
        <button
          type='button'
          onClick={decline}
          className='text-sm text-gray-lighter underline underline-offset-4 hover:text-white'
        >
          Not now
        </button>
      </div>
    </aside>
  )
}
