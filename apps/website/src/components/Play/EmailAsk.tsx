import {useRef, useState} from 'react'
import {EVENTS, track} from '@whocards/observability/events'
import {recordEmailAskDecline, recordEmailAskSignup} from './email-ask'

type Status = {message: string; ok: boolean} | null

export type EmailAskProps = {
  deckId: string
  questionCount: number
  turnstileSiteKey: string
  onClose: () => void
}

const messageOf = (body: unknown) =>
  typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
    ? body.message
    : undefined

/** Web Play's email ask (issue #431): a small panel above the controls that never covers the Card. */
export const EmailAsk = ({deckId, questionCount, turnstileSiteKey, onClose}: EmailAskProps) => {
  const [ready, setReady] = useState(false)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const widgetRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | undefined>(undefined)
  const loadingRef = useRef(false)
  const props = {deck_id: deckId, question_count: questionCount}

  // Turnstile loads on first focus, as in the footer form, so players who decline never pay for it.
  const loadTurnstile = () => {
    const el = widgetRef.current
    if (loadingRef.current || !el) return
    loadingRef.current = true
    const opts = {
      sitekey: turnstileSiteKey,
      action: 'newsletter',
      theme: 'dark',
      callback: () => setReady(true),
      'expired-callback': () => setReady(false),
      'error-callback': () => setReady(false),
    }
    const render = () => {
      widgetIdRef.current = window.turnstile?.render(el, opts)
    }
    if (window.turnstile) {
      render()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.addEventListener('load', render)
    script.addEventListener('error', () => {
      script.remove()
      loadingRef.current = false
      setStatus({
        message: "Couldn't load the bot check. Tap the email field to try again.",
        ok: false,
      })
    })
    document.head.append(script)
  }

  const close = () => {
    if (!done) {
      recordEmailAskDecline()
      track({name: EVENTS.EMAIL_ASK_DECLINED, props})
    }
    onClose()
  }

  const submit = async () => {
    const email = inputRef.current?.value.trim()
    const widgetId = widgetIdRef.current
    if (!email) return
    setSending(true)
    setStatus({message: 'Sending…', ok: true})
    try {
      const res = await fetch('/api/newsletter-subscribe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email,
          source: 'play',
          turnstileToken: (widgetId && window.turnstile?.getResponse(widgetId)) || '',
        }),
      })
      const message = messageOf(await res.json().catch(() => null))
      if (res.ok) {
        recordEmailAskSignup()
        track({name: EVENTS.EMAIL_ASK_SUBMITTED, props})
        setDone(true)
        setStatus({message: message ?? 'Check your inbox to confirm.', ok: true})
      } else {
        setStatus({message: message ?? 'Something went wrong. Please try again.', ok: false})
      }
    } catch {
      setStatus({message: 'Something went wrong. Please try again.', ok: false})
    } finally {
      setSending(false)
      setReady(false)
      if (widgetId) window.turnstile?.reset(widgetId)
    }
  }

  return (
    <aside
      aria-labelledby='email-ask-title'
      className='fixed inset-x-4 bottom-20 z-10 mx-auto flex max-w-sm flex-col gap-3 rounded-2xl border border-white/10 bg-darker p-4 text-white shadow-xl motion-safe:animate-[email-ask-in_300ms_ease-out]'
    >
      <h2 id='email-ask-title' className='font-semibold'>
        Want new questions and decks by email?
      </h2>
      {!done && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
          className='flex flex-col gap-3'
        >
          <div className='flex gap-2'>
            <input
              ref={inputRef}
              aria-label='Email'
              type='email'
              name='email'
              required
              autoComplete='email'
              inputMode='email'
              placeholder='you@example.com'
              onFocus={loadTurnstile}
              onClick={loadTurnstile}
              className='ph-no-capture min-h-11 min-w-0 flex-1 rounded-xl border border-white/25 bg-white/5 px-4 text-white placeholder:text-gray-dark focus:border-primary-light focus:ring-2 focus:ring-primary-light/20 focus:outline-none'
            />
            <button
              type='submit'
              disabled={!ready || sending}
              className='shrink-0 rounded-full bg-yellow-400 px-4 font-semibold text-darker hover:bg-yellow-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light disabled:opacity-60'
            >
              Sign up
            </button>
          </div>
          <div ref={widgetRef} />
        </form>
      )}
      <output
        aria-live='polite'
        className={status?.ok === false ? 'text-sm text-red-400' : 'text-sm text-primary-light'}
      >
        {status?.message}
      </output>
      <button
        type='button'
        onClick={close}
        className='self-start text-sm text-gray-lighter underline underline-offset-4 hover:text-white'
      >
        {done ? 'Close' : 'Not now'}
      </button>
    </aside>
  )
}
