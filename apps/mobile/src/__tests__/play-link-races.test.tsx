/** Warm links landing mid-animation: completions held across the link, then delivered as Reanimated would. */
import React from 'react'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {Linking} from 'react-native'
import {GestureHandlerRootView} from 'react-native-gesture-handler'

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
jest.mock('@/lib/tabletop-store', () => ({getStoredTabletopMode: () => Promise.resolve(false)}))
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

import {UnifiedPlayer} from '../components/unified-player'

type Completion = (finished?: boolean) => void
const Reanimated = jest.requireMock<{withTiming: unknown}>('react-native-reanimated')
const settle = Reanimated.withTiming
let held: Completion[] | null = null
let openLink: (url: string) => void = () => {}

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(Linking, 'addEventListener').mockImplementation((_type, handler) => {
    openLink = (url) => handler({url})
    return {remove: () => {}}
  })
  Reanimated.withTiming = (to: unknown, _config?: unknown, callback?: Completion) => {
    if (!held) callback?.(true)
    else if (callback) held.push(callback)
    return to
  }
})
afterEach(() => {
  Reanimated.withTiming = settle
  held = null
  jest.restoreAllMocks()
  jest.useRealTimers()
})

const renderCardView = async () => {
  await render(
    <GestureHandlerRootView>
      <UnifiedPlayer
        deckSlug="test"
        questionIds={['q1', 'q2', 'q3']}
        questions={{q1: {en: 'First?'}, q2: {en: 'Second?'}, q3: {en: 'Third?'}}}
        languages={['en']}
        poolBacked={false}
        initialGame="pick"
        startId="q1"
      />
    </GestureHandlerRootView>
  )
  await screen.findAllByText('First?', {includeHiddenElements: true})
  held = []
}

const next = () => fireEvent.press(screen.getByLabelText('next question'))

/** Delivers the held completions, the replaced ones first, as cancelled. */
const deliver = async (cancelled: Completion[], finished: Completion[]) => {
  await act(async () => {
    for (const done of cancelled) done(false)
    for (const done of finished) done(true)
  })
}

it('a view=card link during the Card → Full morph lands in Card view', async () => {
  await renderCardView()
  await act(async () => openLink('mobile://play/test?view=full'))
  const toFull = held!.splice(0)
  expect(toFull.length).toBeGreaterThan(0)

  await act(async () => openLink('mobile://play/test?view=card'))
  await deliver(toFull, held!.splice(0))

  expect(screen.getByTestId('pick-stage')).toBeTruthy()
})

it('a view=card link as the Card → Full morph lands stays in Card view', async () => {
  await renderCardView()
  await act(async () => openLink('mobile://play/test?view=full'))
  const toFull = held!.splice(0)
  expect(toFull.length).toBeGreaterThan(0)

  // The Full morph's worklet already finished; its JS commit arrives after the Card link.
  await act(async () => openLink('mobile://play/test?view=card'))
  await deliver([], [...toFull, ...held!.splice(0)])

  expect(screen.getByTestId('pick-stage')).toBeTruthy()
})

it('a view=full link as the Full → Card morph lands keeps morphing to Full', async () => {
  await renderCardView()
  await act(async () => openLink('mobile://play/test?view=full'))
  await deliver([], held!.splice(0))
  expect(screen.queryByTestId('pick-stage')).toBeNull()

  await act(async () => openLink('mobile://play/test?view=card'))
  const toCard = held!.splice(0)
  expect(toCard.length).toBeGreaterThan(0)

  // The Card morph's worklet already finished; its JS commit arrives after the Full link.
  await act(async () => openLink('mobile://play/test?view=full'))
  const toFull = held!.splice(0)
  await deliver([], toCard)
  expect(screen.getByTestId('pick-stage', {includeHiddenElements: true}).props.pointerEvents).toBe(
    'none'
  )

  await deliver([], toFull)
  expect(screen.queryByTestId('pick-stage')).toBeNull()
})

it('an old Card commit held across Full → Card links keeps the newest Card morph going', async () => {
  await renderCardView()
  await act(async () => openLink('mobile://play/test?view=full'))
  await deliver([], held!.splice(0))
  expect(screen.queryByTestId('pick-stage')).toBeNull()

  await act(async () => openLink('mobile://play/test?view=card'))
  const oldCard = held!.splice(0)
  expect(oldCard.length).toBeGreaterThan(0)

  // The first Card morph's worklet already finished; its JS commit arrives after both links.
  await act(async () => openLink('mobile://play/test?view=full'))
  const toFull = held!.splice(0)
  await act(async () => openLink('mobile://play/test?view=card'))
  const newCard = held!.splice(0)
  await deliver(toFull, oldCard)
  expect(screen.getByTestId('pick-stage', {includeHiddenElements: true}).props.pointerEvents).toBe(
    'none'
  )

  await deliver([], newCard)
  expect(screen.getByTestId('pick-stage')).toBeTruthy()
})

it("a Card move cancelled by a warm link can't release the next move", async () => {
  await renderCardView()

  await act(async () => next())
  const beforeLink = held!.splice(0)
  expect(beforeLink.length).toBeGreaterThan(0)

  await act(async () => openLink('mobile://play/test?q=q3'))
  await act(async () => next())
  const current = held!.splice(0)
  expect(current.length).toBeGreaterThan(0)

  // The stale move's cancelled completion arrives while the new move is still running.
  await deliver(beforeLink, [])
  await act(async () => next())
  expect(held).toHaveLength(0)
})
