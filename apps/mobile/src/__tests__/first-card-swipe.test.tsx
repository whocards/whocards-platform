import React from 'react'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {Linking} from 'react-native'
import {GestureHandlerRootView, State} from 'react-native-gesture-handler'
import {fireGestureHandler, getByGestureTestId} from 'react-native-gesture-handler/jest-utils'

jest.setTimeout(20_000)

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}))
// Holding parks every animation at its end value without finishing it, so a test can read which way it went.
const mockHeld: ((finished: boolean) => void)[] = []
let mockHolding = false
jest.mock('react-native-reanimated', () => {
  const mock = require('@/test-utils/reanimated-mock').reanimatedMock()
  return {
    ...mock,
    withTiming: <T,>(to: T, config?: unknown, callback?: (finished: boolean) => void): T => {
      if (!mockHolding) return mock.withTiming(to, config, callback)
      if (callback) mockHeld.push(callback)
      return to
    },
  }
})
jest.mock('expo-router', () => ({useRouter: () => ({back: jest.fn(), push: jest.fn()})}))
jest.mock('@/hooks/use-review-prompt', () => ({useReviewPrompt: () => jest.fn()}))
jest.mock('@/lib/app-review', () => ({
  incrementCardCount: jest.fn().mockResolvedValue(undefined),
  incrementSessionCount: jest.fn().mockResolvedValue(undefined),
}))
jest.mock('@/lib/device-id', () => ({getDeviceId: jest.fn().mockResolvedValue('device')}))
jest.mock('@/lib/answer-queue', () => ({enqueue: jest.fn(), flush: jest.fn()}))
jest.mock('@/lib/notification-store', () => ({notePromptShown: jest.fn()}))
jest.mock('@/components/settings-modal', () => ({SettingsModal: () => null}))
jest.mock('@/hooks/use-theme-setting', () => ({
  useThemeSetting: () => ({theme: 'system', select: jest.fn()}),
}))
jest.mock('@/lib/tabletop-store', () => ({
  getStoredTabletopMode: jest.fn().mockResolvedValue(false),
}))
const mockCardAnimation = jest.fn()
jest.mock('@/lib/card-animation-store', () => ({
  getStoredCardAnimation: () => mockCardAnimation(),
}))
let mockStoredSwipe: 'left' | 'right' | undefined
const mockSetSwipe = jest.fn()
jest.mock('@/lib/swipe-direction-store', () => ({
  getStoredSwipeDirection: () => Promise.resolve(mockStoredSwipe),
  setStoredSwipeDirection: (direction: 'left' | 'right') => {
    mockSetSwipe(direction)
    mockStoredSwipe = direction
    return Promise.resolve()
  },
}))
jest.mock('@/lib/language-store', () => ({
  getStoredLanguage: jest.fn().mockResolvedValue(undefined),
  getStoredSecondaryLanguages: jest.fn().mockResolvedValue([]),
}))
jest.mock('@/lib/haptics', () => ({selection: jest.fn(), impact: jest.fn()}))
jest.mock('@whocards/observability', () => ({trackEvent: jest.fn(), logWarn: jest.fn()}))
jest.mock('@whocards/observability/events', () => {
  const actual = jest.requireActual('@whocards/observability/events')
  return {...actual, track: jest.fn()}
})

import type {GameId} from '@whocards/decks'
import {EVENTS, track} from '@whocards/observability/events'
import {UnifiedPlayer} from '../components/unified-player'
import {selection} from '../lib/haptics'
import {setUiLanguage, translate} from '../lib/i18n'
import {resolvedStyle} from '@/test-utils/resolved-style'

const TEXTS = ['What made you smile today?', 'Who taught you to ride a bike?', 'Where next?']

const renderPlayer = async (initialGame: GameId, startId?: string) => {
  await render(
    <GestureHandlerRootView>
      <UnifiedPlayer
        deckSlug="test"
        questionIds={['q1', 'q2', 'q3']}
        questions={{q1: {en: TEXTS[0]}, q2: {en: TEXTS[1]}, q3: {en: TEXTS[2]}}}
        languages={['en']}
        poolBacked={false}
        initialGame={initialGame}
        startId={startId}
      />
    </GestureHandlerRootView>
  )
  await act(() => jest.advanceTimersByTime(50))
}

const shown = () => TEXTS.find((text) => screen.queryByText(text))
const onDeck = () => screen.queryByLabelText(translate('a11y.pickACard')) !== null

const drag = (testId: string, translationX: number, release = true) =>
  act(() =>
    fireGestureHandler(getByGestureTestId(testId), [
      {state: State.BEGAN},
      {state: State.ACTIVE, translationX},
      ...(release ? [{state: State.END, translationX}] : []),
    ])
  )

const swipe = async (testId: string, translationX: number) => {
  await drag(testId, translationX)
  await act(() => jest.advanceTimersByTime(50))
}

/** Finish the held animations; any step they start is held in turn. */
const finishHeld = async () => {
  await act(() => mockHeld.splice(0).forEach((finish) => finish(true)))
  await act(() => jest.advanceTimersByTime(50))
}

type Node = ReturnType<typeof screen.getByText>

const transformOf = (node: Node): Record<string, unknown> => {
  const transform = resolvedStyle(node).transform
  return Array.isArray(transform) ? Object.assign({}, ...transform) : {}
}

/** The nearest view around `text` that `match` picks out. */
const around = (text: string, match: (node: Node) => boolean) => {
  for (const leaf of screen.getAllByText(text)) {
    for (let node: Node | null = leaf; node; node = node.parent) {
      if (match(node)) return node
    }
  }
  throw new Error(`nothing around "${text}" matches`)
}

const degrees = (transform: Record<string, unknown>) => Number.parseFloat(String(transform.rotateY))

/** The screen side a held Full view step moves `text` toward: 1 right, -1 left. */
const fullViewSide = (text: string) => {
  const t = transformOf(
    around(text, (node) => {
      const keys = transformOf(node)
      return 'translateX' in keys && 'rotateY' in keys
    })
  )
  // A slide moves it sideways; a turn swings its face (negative rotateY swings it left).
  return Math.sign(Number(t.translateX)) || Math.sign(degrees(t))
}

/** The screen side a held Card view move takes the Card face showing `text` toward. */
const cardSide = (text: string, move: 'slide' | 'turn-down' | 'turn-up') => {
  if (move === 'slide') {
    const wrapper = around(text, (node) => resolvedStyle(node).zIndex === 300)
    return Math.sign(Number(transformOf(wrapper).translateX))
  }
  // The face's rotateY ends at ±180 face-down (falling from ±360) or ±360 face-up (rising from ±180).
  const face = degrees(transformOf(around(text, (node) => 'rotateY' in transformOf(node))))
  return move === 'turn-up' ? Math.sign(face) : -Math.sign(face)
}

let openLink: (url: string) => void = () => {}
jest.spyOn(Linking, 'addEventListener').mockImplementation((_type, handler) => {
  openLink = (url) => handler({url})
  return {remove: () => {}}
})

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  mockHolding = false
  mockHeld.length = 0
  jest.useRealTimers()
  setUiLanguage('en')
})

describe.each([
  ['English', 'en', 200],
  ['Hebrew', 'he', -200],
] as const)('%s', (_label, language, backX) => {
  const fingerSide = Math.sign(backX)
  beforeEach(() => {
    setUiLanguage(language)
    // The Language's own default, stored, so no swipe here teaches a new one.
    mockStoredSwipe = backX > 0 ? 'left' : 'right'
  })

  describe.each(['slide', 'flip'] as const)('%s', (animation) => {
    beforeEach(() => mockCardAnimation.mockResolvedValue(animation))

    it('Full screen: Back on a fresh first Question goes forward the finger’s way; on the second it goes back', async () => {
      await renderPlayer('wh', 'q1')
      mockHolding = true
      await swipe('question-pan', backX)
      expect(fullViewSide(TEXTS[0])).toBe(fingerSide)
      await finishHeld()
      expect(shown()).toBe(TEXTS[1])
      await swipe('question-pan', backX)
      expect(fullViewSide(TEXTS[1])).toBe(fingerSide)
      await finishHeld()
      expect(shown()).toBe(TEXTS[0])
    })

    it('Full screen: a Back drag on the first Question brings in the next one', async () => {
      await renderPlayer('wh', 'q1')
      await drag('question-pan', backX / 2, false)
      expect(screen.queryByText(TEXTS[1])).toBeTruthy()
    })

    it('Full screen: a fast second Back swipe that lands on the first Question, the second seen, nudges and stays', async () => {
      await renderPlayer('wh', 'q2')
      mockHolding = true
      await swipe('question-pan', backX)
      await swipe('question-pan', backX)
      await finishHeld()
      expect(fullViewSide(TEXTS[0])).toBe(fingerSide)
      await finishHeld()
      expect(mockHeld).toHaveLength(0)
      expect(shown()).toBe(TEXTS[0])
    })

    it('Full screen: Back on the first Question with the second seen nudges the finger’s way, then Next still works', async () => {
      await renderPlayer('wh', 'q1')
      await swipe('question-pan', -backX)
      await swipe('question-pan', backX)
      expect(shown()).toBe(TEXTS[0])
      jest.mocked(selection).mockClear()
      mockHolding = true
      await swipe('question-pan', backX)
      expect(fullViewSide(TEXTS[0])).toBe(fingerSide)
      expect(selection).toHaveBeenCalledTimes(1)
      await finishHeld()
      expect(mockHeld).toHaveLength(0)
      expect(fullViewSide(TEXTS[0])).toBe(0)
      expect(shown()).toBe(TEXTS[0])
      mockHolding = false
      await swipe('question-pan', -backX)
      expect(shown()).toBe(TEXTS[1])
    })

    it('Full screen: fast Back swipes from the first Question go forward, then back', async () => {
      await renderPlayer('wh', 'q1')
      mockHolding = true
      await swipe('question-pan', backX)
      await swipe('question-pan', backX)
      await finishHeld()
      // Now on the second Question, going back.
      expect(fullViewSide(TEXTS[1])).toBe(fingerSide)
      await finishHeld()
      expect(shown()).toBe(TEXTS[0])
    })

    it('Full screen: a fast second tap on the bar’s Back stops at the first Question', async () => {
      await renderPlayer('wh', 'q2')
      mockHolding = true
      const back = screen.getByLabelText(translate('a11y.previousQuestion'))
      await fireEvent.press(back)
      await fireEvent.press(back)
      await finishHeld()
      await finishHeld()
      expect(shown()).toBe(TEXTS[0])
      expect(mockHeld).toHaveLength(0)
    })

    it('Card: Back on a fresh first Card puts it down the finger’s way; on the second it brings the first back', async () => {
      await renderPlayer('pick', 'q1')
      mockHolding = true
      await swipe('card-pan', backX)
      expect(cardSide(TEXTS[0], animation === 'slide' ? 'slide' : 'turn-down')).toBe(fingerSide)
      await finishHeld()
      mockHolding = false
      expect(onDeck()).toBe(true)
      await fireEvent.press(screen.getByLabelText(translate('a11y.pickACard')))
      await act(() => jest.advanceTimersByTime(50))
      expect(shown()).toBe(TEXTS[1])
      await swipe('card-pan', backX)
      expect(shown()).toBe(TEXTS[0])
    })

    it('Card: Back on the first Card with the second seen nudges the finger’s way, then Next still works', async () => {
      await renderPlayer('pick', 'q1')
      await swipe('card-pan', -backX)
      await fireEvent.press(screen.getByLabelText(translate('a11y.pickACard')))
      await act(() => jest.advanceTimersByTime(50))
      await swipe('card-pan', backX)
      expect(shown()).toBe(TEXTS[0])
      jest.mocked(selection).mockClear()
      mockHolding = true
      await swipe('card-pan', backX)
      expect(cardSide(TEXTS[0], animation === 'slide' ? 'slide' : 'turn-down')).toBe(fingerSide)
      expect(selection).toHaveBeenCalledTimes(1)
      await finishHeld()
      expect(mockHeld).toHaveLength(0)
      expect(onDeck()).toBe(false)
      expect(shown()).toBe(TEXTS[0])
      mockHolding = false
      await swipe('card-pan', -backX)
      expect(shown()).toBe(TEXTS[1])
    })

    it('Card: Back on the Deck before the first deal deals a Card, turning the finger’s way', async () => {
      await renderPlayer('pick')
      expect(onDeck()).toBe(true)
      expect(shown()).toBeUndefined()
      mockHolding = true
      await swipe('card-pan', backX)
      expect(track).toHaveBeenCalledWith(expect.objectContaining({name: EVENTS.CARD_PICKED}))
      expect(onDeck()).toBe(false)
      expect(cardSide(shown()!, 'turn-up')).toBe(fingerSide)
    })
  })
})

describe.each([
  ['English', 'en', 'right', 200],
  ['Hebrew', 'he', 'left', -200],
] as const)(
  '%s, nothing stored: the first swipe that moves a Card sets Next',
  (_l, language, side, x) => {
    beforeEach(() => {
      setUiLanguage(language)
      mockStoredSwipe = undefined
      mockSetSwipe.mockClear()
      mockCardAnimation.mockResolvedValue('slide')
    })

    it(`Full screen: a first swipe ${side} stores ${side}, and ${side} goes forward after`, async () => {
      await renderPlayer('wh', 'q1')
      await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[1])
      expect(mockSetSwipe).toHaveBeenCalledWith(side)
      await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[2])
      await swipe('question-pan', -x)
      expect(shown()).toBe(TEXTS[1])
      expect(mockSetSwipe).toHaveBeenCalledTimes(1)
    })

    it(`Full screen: a fast second swipe ${side} while the first is still moving goes forward too`, async () => {
      await renderPlayer('wh', 'q1')
      mockHolding = true
      await swipe('question-pan', x)
      await swipe('question-pan', x)
      await finishHeld()
      await finishHeld()
      expect(shown()).toBe(TEXTS[2])
    })

    it(`Full screen: the bar’s Next pressed while the first swipe ${side} is still moving goes forward`, async () => {
      await renderPlayer('wh', 'q1')
      mockHolding = true
      await swipe('question-pan', x)
      await fireEvent.press(screen.getByLabelText(translate('a11y.nextQuestion')))
      await finishHeld()
      await finishHeld()
      expect(shown()).toBe(TEXTS[2])
    })

    it(`Full screen: a link that cuts the first swipe ${side} short still leaves ${side} as Next`, async () => {
      await renderPlayer('wh', 'q1')
      mockHolding = true
      await swipe('question-pan', x)
      await act(() => openLink('mobile://play/test?q=q2'))
      mockHolding = false
      mockHeld.length = 0
      await act(() => jest.advanceTimersByTime(50))
      expect(shown()).toBe(TEXTS[1])
      await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[2])
    })

    it(`Card: a first swipe ${side} on the Deck deals and stores ${side}; ${side} then puts the Card down`, async () => {
      await renderPlayer('pick')
      await swipe('card-pan', x)
      expect(onDeck()).toBe(false)
      expect(mockSetSwipe).toHaveBeenCalledWith(side)
      await swipe('card-pan', x)
      expect(onDeck()).toBe(true)
    })

    it('a stored pick is never overwritten by an opposite first swipe', async () => {
      mockStoredSwipe = side === 'right' ? 'left' : 'right'
      await renderPlayer('wh', 'q1')
      await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[1])
      await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[0])
      expect(mockSetSwipe).not.toHaveBeenCalled()
    })

    it('the bar’s Next stores nothing', async () => {
      await renderPlayer('wh', 'q1')
      await fireEvent.press(screen.getByLabelText(translate('a11y.nextQuestion')))
      await act(() => jest.advanceTimersByTime(50))
      expect(shown()).toBe(TEXTS[1])
      expect(mockSetSwipe).not.toHaveBeenCalled()
    })
  }
)
