import React from 'react'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {Dimensions} from 'react-native'
import {GestureHandlerRootView, State} from 'react-native-gesture-handler'
import {fireGestureHandler, getByGestureTestId} from 'react-native-gesture-handler/jest-utils'

jest.setTimeout(20_000)

let mockReduceMotion = false
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}))
jest.mock('react-native-reanimated', () => ({
  ...require('@/test-utils/reanimated-mock').reanimatedMock(),
  useReducedMotion: () => mockReduceMotion,
}))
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
let mockTabletop = false
jest.mock('@/lib/tabletop-store', () => ({
  getStoredTabletopMode: () => Promise.resolve(mockTabletop),
}))
jest.mock('@/lib/card-animation-store', () => ({
  getStoredCardAnimation: jest.fn().mockResolvedValue('slide'),
}))
jest.mock('@/lib/language-store', () => ({
  getStoredLanguage: jest.fn().mockResolvedValue(undefined),
  getStoredSecondaryLanguages: jest.fn().mockResolvedValue([]),
}))
jest.mock('@whocards/observability', () => ({trackEvent: jest.fn(), logWarn: jest.fn()}))
jest.mock('@whocards/observability/events', () => {
  const actual = jest.requireActual('@whocards/observability/events')
  return {...actual, track: jest.fn()}
})

import type {GameId} from '@whocards/decks'
import type {Capture} from '../lib/capture-link'
import {UnifiedPlayer} from '../components/unified-player'
import {setUiLanguage, translate} from '../lib/i18n'

const TEXTS = ['What made you smile today?', 'Who taught you to ride a bike?', 'Where next?']

const renderPlayer = async (initialGame: GameId, capture?: Capture) => {
  await render(
    <GestureHandlerRootView>
      <UnifiedPlayer
        deckSlug="test"
        questionIds={['q1', 'q2', 'q3']}
        questions={{q1: {en: TEXTS[0]}, q2: {en: TEXTS[1]}, q3: {en: TEXTS[2]}}}
        languages={['en']}
        poolBacked={false}
        initialGame={initialGame}
        startId="q1"
        capture={capture}
      />
    </GestureHandlerRootView>
  )
  await screen.findAllByText(TEXTS[0], {includeHiddenElements: true})
  // The bar starts shown and hides itself after 3 s.
  await act(() => jest.advanceTimersByTime(3500))
}

const barShown = () => screen.getByTestId('player-chrome').props.pointerEvents === 'box-none'
const shown = () => TEXTS.find((text) => screen.queryByText(text))

const tap = async (testId: string, y = 100) => {
  await act(() =>
    fireGestureHandler(getByGestureTestId(testId), [
      {state: State.BEGAN, y},
      {state: State.ACTIVE, y},
      {state: State.END, y},
    ])
  )
  await act(() => jest.advanceTimersByTime(50))
}

const swipe = async (testId: string, translationX: number) => {
  await act(() =>
    fireGestureHandler(getByGestureTestId(testId), [
      {state: State.BEGAN},
      {state: State.ACTIVE, translationX},
      {state: State.END, translationX},
    ])
  )
  await act(() => jest.advanceTimersByTime(50))
}

beforeEach(() => {
  jest.useFakeTimers()
  mockReduceMotion = false
  mockTabletop = false
})
afterEach(() => jest.useRealTimers())

describe.each([
  ['motion', false, false],
  ['reduced motion', true, false],
  ['Tabletop', false, true],
])('Play chrome with %s', (_label, reduceMotion, tabletop) => {
  beforeEach(() => {
    mockReduceMotion = reduceMotion
    mockTabletop = tabletop
  })

  it('Full screen: a tap on the Question moves on and leaves the bar hidden', async () => {
    await renderPlayer('wh')
    expect(barShown()).toBe(false)
    await tap('question-tap')
    expect(shown()).toBe(TEXTS[1])
    expect(barShown()).toBe(false)
  })

  it('Full screen: a tap on the strip under the Question toggles the bar and stays put', async () => {
    await renderPlayer('wh')
    const stripY = Dimensions.get('window').height - 60
    await tap('question-tap', stripY)
    expect(shown()).toBe(TEXTS[0])
    expect(barShown()).toBe(true)
    await tap('question-tap', stripY)
    expect(shown()).toBe(TEXTS[0])
    expect(barShown()).toBe(false)
  })

  it('Full screen: the bottom quarter shows the bar, Tabletop included', async () => {
    await renderPlayer('wh')
    await tap('question-tap', Dimensions.get('window').height * 0.8)
    expect(shown()).toBe(TEXTS[0])
    expect(barShown()).toBe(true)
  })

  it('Full screen: a tap just below the Question, above the bottom quarter, moves on', async () => {
    await renderPlayer('wh')
    await tap('question-tap', Dimensions.get('window').height * 0.65)
    expect(shown()).toBe(TEXTS[1])
    expect(barShown()).toBe(false)
  })

  it('Full screen: swipes change the Question without showing the bar', async () => {
    await renderPlayer('wh')
    await swipe('question-pan', -200)
    expect(shown()).toBe(TEXTS[1])
    await swipe('question-pan', 200)
    expect(shown()).toBe(TEXTS[0])
    expect(barShown()).toBe(false)
  })

  it('Card: swipes and Card taps leave the bar hidden; a tap off the Card shows it', async () => {
    await renderPlayer('pick')
    await swipe('card-pan', -200)
    expect(screen.getByLabelText('Pick a card')).toBeTruthy()
    await swipe('card-pan', 200)
    expect(shown()).toBe(TEXTS[0])
    await tap('card-tap')
    expect(screen.getByLabelText('Pick a card')).toBeTruthy()
    expect(barShown()).toBe(false)
    await tap('table-tap')
    expect(barShown()).toBe(true)
    await tap('table-tap')
    expect(barShown()).toBe(false)
  })

  it('touching the bar keeps it up past its hide timer', async () => {
    await renderPlayer('wh')
    await tap('question-tap', Dimensions.get('window').height - 60)
    await act(() => jest.advanceTimersByTime(2500))
    await fireEvent(screen.getByTestId('player-chrome'), 'touchStart')
    await fireEvent.press(screen.getByLabelText('next question'))
    await act(() => jest.advanceTimersByTime(2500))
    expect(shown()).toBe(TEXTS[1])
    expect(barShown()).toBe(true)
    await act(() => jest.advanceTimersByTime(1000))
    expect(barShown()).toBe(false)
  })
})

describe('in Hebrew, swipes mirror', () => {
  beforeEach(() => setUiLanguage('he'))
  afterEach(() => setUiLanguage('en'))

  it('Full screen: right is Next, left is Back, and left on the first Question stays put', async () => {
    await renderPlayer('wh')
    await swipe('question-pan', -200)
    expect(shown()).toBe(TEXTS[0])
    await swipe('question-pan', 200)
    expect(shown()).toBe(TEXTS[1])
    await swipe('question-pan', -200)
    expect(shown()).toBe(TEXTS[0])
  })

  it('Card: right puts the Card down, left brings it back', async () => {
    await renderPlayer('pick')
    await swipe('card-pan', 200)
    expect(screen.getByLabelText(translate('a11y.pickACard'))).toBeTruthy()
    await swipe('card-pan', -200)
    expect(shown()).toBe(TEXTS[0])
  })
})

describe('a capture link', () => {
  it('bar=1 keeps the bar up past its hide timer', async () => {
    await renderPlayer('pick', {bar: true})
    expect(barShown()).toBe(true)
  })

  it('sheet=share-ask opens the Share sheet with Ask someone expanded', async () => {
    await renderPlayer('pick', {sheet: 'share-ask', bar: false})
    expect(screen.getByLabelText('Your name (optional)')).toBeTruthy()
  })

  it('sheet=share opens the Share sheet on its rows', async () => {
    await renderPlayer('wh', {sheet: 'share', bar: false})
    expect(screen.getByText('Ask someone')).toBeTruthy()
    expect(screen.queryByLabelText('Your name (optional)')).toBeNull()
  })

  it('no sheet leaves the Share sheet closed', async () => {
    await renderPlayer('wh', {bar: false})
    expect(screen.queryByText('Ask someone')).toBeNull()
  })
})
