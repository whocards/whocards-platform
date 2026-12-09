/**
 * @whocards/observability/events
 *
 * Domain-level event catalog, nav-action mapper, and dwell-time tracker.
 * This subpath may import from @whocards/decks TYPES only (one-way dependency;
 * decks must never import observability — no cycles).
 */
import type {NavAction, NavState} from '@whocards/decks/engine'
import type {EventProps, ObsEvent} from '../index'
import {trackEvent} from '../index'

// ---------------------------------------------------------------------------
// Event catalog — typed names + per-event payload types
// ---------------------------------------------------------------------------

export const EVENTS = {
  DECK_OPENED: 'deck_opened',
  GAME_STARTED: 'game_started',
  QUESTION_SHOWN: 'question_shown',
  QUESTION_NEXT: 'question_next',
  QUESTION_PREVIOUS: 'question_previous',
  QUESTION_VIEWED: 'question_viewed',
  DECK_CYCLED: 'deck_cycled',
  CARD_PICKED: 'card_picked',
  LANGUAGE_CHANGED: 'language_changed',
  SECONDARY_LANGUAGES_CHANGED: 'secondary_languages_changed',
  TABLETOP_MODE_CHANGED: 'tabletop_mode_changed',
  THEME_CHANGED: 'theme_changed',
  GAME_CHANGED: 'game_changed',
  CARD_ANIMATION_CHANGED: 'card_animation_changed',
  DAILY_QUESTION_CHANGED: 'daily_question_changed',
  APP_REVIEW_ELIGIBLE: 'app_review_eligible',
  APP_REVIEW_REQUESTED: 'app_review_requested',
  SHARE_SHEET_OPENED: 'share_sheet_opened',
  SHARE_COMPLETED: 'share_completed',
  ASK_SENT: 'ask_sent',
  ASK_OPENED: 'ask_opened',
  ASK_ANSWER_STARTED: 'ask_answer_started',
  PROMPT_SCHEDULED: 'prompt_scheduled',
  PROMPT_OPENED: 'prompt_opened',
  PROMPT_PLAYED: 'prompt_played',
  EVENT_REQUEST_SUBMITTED: 'event_request_submitted',
  EMAIL_ASK_SHOWN: 'email_ask_shown',
  EMAIL_ASK_DECLINED: 'email_ask_declined',
  EMAIL_ASK_SUBMITTED: 'email_ask_submitted',
  APP_ASK_SHOWN: 'app_ask_shown',
  APP_ASK_DECLINED: 'app_ask_declined',
  APP_ASK_CLICKED: 'app_ask_clicked',
  REQUEST_CARDS_SUBMITTED: 'request_cards_submitted',
  PRINT_DOWNLOADED: 'print_downloaded',
  CONTACT_SUBMITTED: 'contact_submitted',
  OFFER_VIEWED: 'offer_viewed',
  OFFER_CLICKED: 'offer_clicked',
  OFFER_INTEREST_SUBMITTED: 'offer_interest_submitted',
} as const

/** Game ids used in event payloads — single source of truth for the `game` prop. */
export const GAMES = {WH: 'wh', PICK: 'pick'} as const

/** The rows offered by the Share sheet (epic #152, ask: issue #434) — one shape for web and mobile. */
export type ShareFormat = 'link' | 'story' | 'post' | 'ask'

export type DeckOpenedProps = {deck_id: string; source: string}
export type GameStartedProps = {
  deck_id: string
  game: string
  language: string
  secondary_languages?: string[]
  /** Web only: the device's nth calendar day of play (issue #433); 1 when storage is unavailable. */
  visit_number?: number
  /** Web only: days since the device's previous visit; absent on a first visit. */
  days_since_last_visit?: number
}
export type QuestionShownProps = {
  deck_id: string
  question_id: string
  language: string
  source: string
}
export type QuestionNextProps = {
  deck_id: string
  from_question_id: string
  to_question_id: string
  language: string
}
export type QuestionPreviousProps = {
  deck_id: string
  from_question_id: string
  to_question_id: string
  language: string
}
export type ViewReason = 'advanced' | 'previous' | 'backgrounded' | 'closed'
export type QuestionViewedProps = {
  deck_id: string
  question_id: string
  language: string
  dwell_ms: number
  reason: ViewReason
}
export type DeckCycledProps = {deck_id: string; game: string}
/** The pick tap itself — distinct from question_shown so re-reads don't inflate it. */
export type CardPickedProps = {deck_id: string; game: string}
export type LanguageChangedProps = {deck_id: string; from: string; to: string}
export type SecondaryLanguagesChangedProps = {deck_id: string; secondary: string[]}
/**
 * Tabletop mode toggled (issue #148, a Display setting). The preference is
 * global (see tabletop-store.ts). It was originally flipped from inside a
 * deck's play screen, where `deck_id` recorded which deck the player was on;
 * since the Settings menu (issue #176) the toggle lives on the deck-less home
 * screen, so `deck_id` is optional and absent from new events.
 */
export type TabletopModeChangedProps = {deck_id?: string; enabled: boolean}
/**
 * Theme setting changed (issue #163, a Display setting). Global and not
 * deck-scoped — chosen from the Library screen's "Theme" sheet, outside any
 * deck context — so unlike `TabletopModeChangedProps` this carries no
 * `deck_id`. Records the new value only (the store, not a from/to pair),
 * mirroring `SecondaryLanguagesChangedProps`.
 */
export type ThemeChangedProps = {theme: 'system' | 'light' | 'dark'}
/** The stored Game changed in Settings (it applies on the next Play, or once the in-play sheet closes). */
export type GameChangedProps = {from: string; to: string}
/** How a Card moves on (a Display setting). */
export type CardAnimationChangedProps = {animation: 'slide' | 'flip'}
/** The daily Question notification switched on/off or moved; `hour`/`minute` are local time. */
export type DailyQuestionChangedProps = {enabled: boolean; hour: number; minute: number}
export type AppReviewEligibleProps = {
  app_version: string
  card_count: number
  session_count: number
}
// `platform` is React Native's `Platform.OS` ('ios' | 'android'); typed as string
// here so the shared (web + mobile) package needn't depend on react-native types.
export type AppReviewRequestedProps = {app_version: string; platform: string}
/**
 * A completed Share (epic #152): the Web Share API succeeded, the clipboard-copy
 * fallback succeeded, or a Share Card PNG download was triggered. Fired by both
 * the web player and mobile Share sheet (#154/#155) with the same shape so both
 * surfaces roll into one growth metric. A cancelled OS share sheet is NOT a
 * completed share — callers must not emit this for a user-abandoned share.
 */
export type ShareCompletedProps = {
  deck_id: string
  question_id: string
  language: string
  game: string
  format: ShareFormat
}
/** The OS share sheet opened, completed or not: Android's chooser and image shares never confirm completion (issue #200). */
export type ShareSheetOpenedProps = ShareCompletedProps
/** The Share events a Share sheet reports; each carries the same props. */
export type ShareEventName =
  | typeof EVENTS.SHARE_SHEET_OPENED
  | typeof EVENTS.SHARE_COMPLETED
  | typeof EVENTS.ASK_SENT
/**
 * An ask (issue #434) was sent from a Share sheet; same props as a Share. The sender's
 * name never travels in any ask event.
 */
export type AskSentProps = ShareCompletedProps
/** Someone opened an ask link on the web, or tapped its Reply. */
export type AskLandingProps = {deck_id: string; question_id: string; language: string}

/** The app re-filled its rolling window of daily Question of the Day notifications (issue #362). */
export type PromptScheduledProps = {count: number}
/** A Question of the Day notification was tapped (issue #363). */
export type PromptOpenedProps = {question_id: string; language: string}
/** The player showed the Question a tapped notification asked for (issue #363). */
export type PromptPlayedProps = {deck_id: string; question_id: string; language: string}
/** Web Play's email ask (issue #431); the email itself never goes in an event. */
export type EmailAskProps = {deck_id: string; question_count: number}
/** Web Play's get-the-app ask (issue #435). */
export type AppAskProps = {deck_id: string; platform: 'ios' | 'android'; question_count: number}
/** A server-confirmed /request-cards order; never the name, email or address. */
export type RequestCardsSubmittedProps = {quantity: number; zone: string; total: number | 'quote'}
/** A PDF download from /print: the full deck, or the one-page test print. */
export type PrintDownloadedProps = {kind: 'deck' | 'test'; preset: string; language: string}
/** A /contact message the server sent; `about` is the form's topic, never the message. */
export type ContactSubmittedProps = {about: string}
/** A priced offer on the website seen, its button clicked, or its "tell me when" form sent; never the email. */
export type OfferProps = {offer_id: string}

// ---------------------------------------------------------------------------
// Typed track wrapper
// ---------------------------------------------------------------------------

/** Typed wrapper over the core `trackEvent` for catalog events. */
export const track = (event: ObsEvent): void => {
  if (event.props !== undefined) {
    trackEvent(event.name, event.props)
  } else {
    trackEvent(event.name)
  }
}

// ---------------------------------------------------------------------------
// Pure nav-action → events mapper
// ---------------------------------------------------------------------------

type NavContext = {deck_id: string; language: string; game: string}

/**
 * Maps a nav action + state transition to zero or more catalog events.
 * Pure — no side-effects, no module state. Callers emit via `track()`.
 *
 * - `next`: emits `question_next`; also `deck_cycled` when ids grew (cycle).
 * - `previous`: emits `question_previous` (empty when clamped at idx 0).
 * - `reset`: emits nothing — a deep-link jump into the deck isn't a nav step (the
 *   new card's `question_shown` is emitted by the caller's question effect).
 * - `question_viewed` is NOT emitted here — that's the view tracker's job.
 */
export const eventsFor = (
  action: NavAction,
  prev: NavState,
  next: NavState,
  ctx: NavContext
): ObsEvent[] => {
  switch (action.type) {
    case 'next': {
      const fromId = prev.ids[prev.idx]
      const toId = next.ids[next.idx]
      if (fromId === undefined || toId === undefined) return []

      const events: ObsEvent[] = [
        {
          name: EVENTS.QUESTION_NEXT,
          props: {
            deck_id: ctx.deck_id,
            from_question_id: fromId,
            to_question_id: toId,
            language: ctx.language,
          } satisfies QuestionNextProps,
        },
      ]

      // ids grew → a fresh shuffle was appended — this is the cycle boundary
      if (next.ids.length > prev.ids.length) {
        events.push({
          name: EVENTS.DECK_CYCLED,
          props: {deck_id: ctx.deck_id, game: ctx.game} satisfies DeckCycledProps,
        })
      }

      return events
    }

    case 'previous': {
      // Clamped at idx 0 in both states — reducer returned same state
      if (prev.idx === 0 && next.idx === 0) return []

      const fromId = prev.ids[prev.idx]
      const toId = next.ids[next.idx]
      if (fromId === undefined || toId === undefined) return []

      return [
        {
          name: EVENTS.QUESTION_PREVIOUS,
          props: {
            deck_id: ctx.deck_id,
            from_question_id: fromId,
            to_question_id: toId,
            language: ctx.language,
          } satisfies QuestionPreviousProps,
        },
      ]
    }

    case 'reset':
      // A deep-link jump into the open deck — not a next/previous nav step.
      return []

    default: {
      const exhaustiveCheck: never = action
      throw new Error(`unreachable nav action: ${JSON.stringify(exhaustiveCheck)}`)
    }
  }
}

// ---------------------------------------------------------------------------
// Stateful dwell-time tracker
// ---------------------------------------------------------------------------

type ViewMeta = {deck_id: string; question_id: string; language: string}

type ViewTrackerState = {meta: ViewMeta; startedAt: number} | null

/** Monotonic clock factory — injectable for tests. */
const defaultNow = (): number =>
  typeof performance !== 'undefined' ? performance.now() : Date.now()

/**
 * Creates a stateful dwell-time tracker.
 *
 * - `startView(meta)` — records the start time for the current question.
 * - `endView(reason)` — computes `dwell_ms`, emits `question_viewed`, clears state.
 *   Calling `endView` with no active view is a no-op.
 *
 * @param emit — injectable emit function (defaults to `trackEvent`)
 * @param now  — injectable clock (defaults to `performance.now()` / `Date.now()`)
 */
export const createViewTracker = (
  emit: (name: string, props?: EventProps) => void = trackEvent,
  now: () => number = defaultNow
): {startView: (meta: ViewMeta) => void; endView: (reason: ViewReason) => void} => {
  let state: ViewTrackerState = null

  const startView = (meta: ViewMeta): void => {
    state = {meta, startedAt: now()}
  }

  const endView = (reason: ViewReason): void => {
    if (state === null) return
    const dwell_ms = Math.max(0, Math.round(now() - state.startedAt))
    const props: QuestionViewedProps = {
      deck_id: state.meta.deck_id,
      question_id: state.meta.question_id,
      language: state.meta.language,
      dwell_ms,
      reason,
    }
    state = null
    emit(EVENTS.QUESTION_VIEWED, props)
  }

  return {startView, endView}
}
