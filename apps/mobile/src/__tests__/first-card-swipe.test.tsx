import React from 'react'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {GestureHandlerRootView, State} from 'react-native-gesture-handler'
import {fireGestureHandler, getByGestureTestId} from 'react-native-gesture-handler/jest-utils'

jest.setTimeout(20_000)

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}))
jest.mock('react-native-reanimated', () => require('@/test-utils/reanimated-mock').reanimatedMock())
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
import {UnifiedPlayer} from '../components/unified-player'
import {setUiLanguage, translate} from '../lib/i18n'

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

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  jest.useRealTimers()
  setUiLanguage('en')
})

describe.each([
  ['English', 'en', 200],
  ['Hebrew', 'he', -200],
] as const)('%s', (_label, language, backX) => {
  beforeEach(() => setUiLanguage(language))

  describe.each(['slide', 'flip'])('%s', (animation) => {
    beforeEach(() => mockCardAnimation.mockResolvedValue(animation))

    it('Full screen: Back on the first Question goes forward; on the second it goes back', async () => {
      await renderPlayer('wh', 'q1')
      await swipe('question-pan', backX)
      expect(shown()).toBe(TEXTS[1])
      await swipe('question-pan', backX)
      expect(shown()).toBe(TEXTS[0])
    })

    it('Full screen: a Back drag on the first Question brings in the next one', async () => {
      await renderPlayer('wh', 'q1')
      await drag('question-pan', backX / 2, false)
      expect(screen.queryByText(TEXTS[1])).toBeTruthy()
    })

    it('Card: Back on the first Card puts it down; on the second it brings the first back', async () => {
      await renderPlayer('pick', 'q1')
      await swipe('card-pan', backX)
      expect(onDeck()).toBe(true)
      await fireEvent.press(screen.getByLabelText(translate('a11y.pickACard')))
      await act(() => jest.advanceTimersByTime(50))
      expect(shown()).toBe(TEXTS[1])
      await swipe('card-pan', backX)
      expect(shown()).toBe(TEXTS[0])
    })

    it('Card: Back on the Deck before the first deal deals a Card', async () => {
      await renderPlayer('pick')
      expect(onDeck()).toBe(true)
      await swipe('card-pan', backX)
      expect(onDeck()).toBe(false)
      expect(shown()).toBeDefined()
    })
  })
})
