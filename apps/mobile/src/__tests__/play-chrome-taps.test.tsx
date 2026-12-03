import React from 'react'
import {Ionicons} from '@expo/vector-icons'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {Dimensions, StyleSheet} from 'react-native'
import {GestureHandlerRootView, State} from 'react-native-gesture-handler'
import {fireGestureHandler, getByGestureTestId} from 'react-native-gesture-handler/jest-utils'

jest.setTimeout(20_000)

let mockReduceMotion = false
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}))
// While set, an animation holds its shared value where it is until step(), so a test can read both ends of it.
let mockHeld: {write: () => void; done?: (finished: boolean) => void}[] | undefined
jest.mock('react-native-reanimated', () => {
  const mock = require('@/test-utils/reanimated-mock').reanimatedMock()
  const HELD = Symbol('held')
  return {
    ...mock,
    useReducedMotion: () => mockReduceMotion,
    withTiming: (to: unknown, config: unknown, done?: (finished: boolean) => void) =>
      mockHeld ? {[HELD]: to, done} : mock.withTiming(to, config, done),
    useSharedValue: (initial: unknown) => {
      const value = mock.useSharedValue(initial)
      if (!value.holds) {
        const write = value.set
        const set = (next: unknown) => {
          if (next && typeof next === 'object' && HELD in next) {
            const held = next as {[HELD]: unknown; done?: (finished: boolean) => void}
            mockHeld?.push({write: () => write(held[HELD]), done: held.done})
          } else write(next)
        }
        Object.defineProperties(value, {
          holds: {value: true},
          set: {value: set},
          value: {get: value.get, set},
        })
      }
      return value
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
let mockTabletop = false
jest.mock('@/lib/tabletop-store', () => ({
  getStoredTabletopMode: () => Promise.resolve(mockTabletop),
}))
let mockCardAnimation = 'slide'
jest.mock('@/lib/card-animation-store', () => ({
  getStoredCardAnimation: () => Promise.resolve(mockCardAnimation),
}))
let mockSwipe: 'left' | 'right' | undefined
jest.mock('@/lib/swipe-direction-store', () => ({
  getStoredSwipeDirection: () => Promise.resolve(mockSwipe),
  setStoredSwipeDirection: (direction: 'left' | 'right') => {
    mockSwipe = direction
    return Promise.resolve()
  },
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
import {holdPan} from '../test-utils/hold-pan'
import {resolvedStyle} from '../test-utils/resolved-style'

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
      {state: State.ACTIVE, translationX: translationX / 2},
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
  mockCardAnimation = 'slide'
  mockHeld = undefined
  mockSwipe = undefined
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

  it('Full screen: right is Next, left is Back', async () => {
    await renderPlayer('wh')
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

// The rotateY of every turning face that shows `text`, in tree order, in degrees.
const faceTurns = (text: string): number[] =>
  screen.getAllByText(text, {includeHiddenElements: true}).flatMap((node) => {
    for (let n: typeof node | null = node; n; n = n.parent) {
      const style: {transform?: Record<string, string>[]} | undefined = StyleSheet.flatten(
        n.props.style
      )
      const rotateY = style?.transform?.find((t) => 'rotateY' in t)?.rotateY
      if (rotateY) return [parseFloat(rotateY)]
    }
    return []
  })
const faceTurn = (text: string) => {
  const [turn, ...more] = faceTurns(text)
  expect(more).toEqual([])
  return turn
}
// Both sides of the Card carry a ?; its face comes after its back.
const cardFace = () => faceTurns('?').at(-1) ?? Number.NaN

// Lands the held animations, reads `look` at their end, then lets their completions run.
const step = async <T,>(look: () => T): Promise<T> => {
  const held = mockHeld?.splice(0) ?? []
  await act(() => held.forEach((h) => h.write()))
  const seen = look()
  await act(() => held.forEach((h) => h.done?.(true)))
  await act(() => jest.advanceTimersByTime(50))
  return seen
}

// Which way a face turned: -1 its rotateY fell (turned left on screen), 1 it rose (turned right).
const way = (from: number, to: number) => Math.sign(to - from)

describe.each([
  ['English', 'en', -1],
  ['Hebrew', 'he', 1],
] as const)('Flip in %s turns the way the finger goes', (_label, language, nextX) => {
  const NEXT = 80 * nextX
  const BACK = -NEXT
  beforeEach(() => {
    setUiLanguage(language)
    mockCardAnimation = 'flip'
  })
  afterEach(() => setUiLanguage('en'))

  it.each([
    ['Next', [], NEXT, 0, 1],
    ['Back', [NEXT * 3], BACK, 1, 0],
  ])(
    'Full view %s: the open Question turns away, the incoming one turns in, both with the finger',
    async (_move, before, dx, from, to) => {
      await renderPlayer('wh')
      for (const x of before) await swipe('question-pan', x)
      expect(shown()).toBe(TEXTS[from])
      mockHeld = []
      // Far enough past edge-on that the incoming Question is the face showing.
      await swipe('question-pan', dx * 2.5)
      const open = [0, faceTurn(TEXTS[from])]
      const incoming = [faceTurn(TEXTS[to])]
      await step(() => {
        open.push(faceTurn(TEXTS[from]))
        incoming.push(faceTurn(TEXTS[to]))
      })
      expect(shown()).toBe(TEXTS[to])
      const finger = Math.sign(dx)
      expect([way(open[0], open[1]), way(open[1], open[2]), way(incoming[0], incoming[1])]).toEqual(
        [finger, finger, finger]
      )
    }
  )

  it.each([
    ['Next puts the Card down', [], NEXT, 'deck'],
    ['Next from the Deck deals', [NEXT], NEXT, 1],
    ['Back from the Deck', [NEXT], BACK, 0],
    ['Back to a seen Card', [NEXT, NEXT], BACK, 0],
    ['Next to a seen Card', [NEXT, NEXT, BACK], NEXT, 1],
  ] as const)('Card view, %s', async (move, before, dx, landsOn) => {
    await renderPlayer('pick')
    for (const x of before) await swipe('card-pan', x)
    mockHeld = []
    await swipe('card-pan', dx)
    const turns = [[cardFace()]]
    turns[0].push(await step(cardFace))
    // A seen Card turns edge-on, then the incoming Card's face turns in: both halves go with the finger.
    if (mockHeld.length && landsOn !== 'deck') {
      const incoming = () => faceTurn(TEXTS[landsOn])
      turns.push([incoming()])
      turns[1].push(await step(incoming))
    }
    expect(
      landsOn === 'deck'
        ? screen.queryByLabelText(translate('a11y.pickACard'))
        : screen.queryByText(TEXTS[landsOn])
    ).toBeTruthy()
    const finger = Math.sign(dx)
    expect(turns.map(([from, to]) => way(from, to))).toEqual(turns.map(() => finger))
    expect(turns).toHaveLength(move.includes('seen') ? 2 : 1)
  })
})

describe('a picked swipe direction', () => {
  afterEach(() => setUiLanguage('en'))

  it.each([
    ['right', 'en', 200],
    ['left', 'he', -200],
  ] as const)('%s, in %s, is Next whatever the Language', async (picked, language, next) => {
    mockSwipe = picked
    setUiLanguage(language)
    await renderPlayer('wh')
    await swipe('question-pan', next)
    expect(shown()).toBe(TEXTS[1])
    await swipe('question-pan', -next)
    expect(shown()).toBe(TEXTS[0])
    await swipe('question-pan', next)
    expect(shown()).toBe(TEXTS[1])
  })
})

// The side of the bar Next sits on, and the way its chevron points.
const barNext = () => {
  const next = screen.getByLabelText(translate('a11y.nextQuestion'), {includeHiddenElements: true})
  let row = next.parent
  while (row && !String(resolvedStyle(row).flexDirection).startsWith('row')) row = row.parent
  const glyph = next.queryAll(
    (n) => StyleSheet.flatten(n.props.style)?.fontFamily === 'ionicons'
  )[0]
  return {
    side: row && resolvedStyle(row).flexDirection === 'row' ? 'right' : 'left',
    points:
      [glyph?.props.children].flat()[0] ===
      String.fromCodePoint(Number(Ionicons.glyphMap['chevron-forward']))
        ? 'right'
        : 'left',
  }
}

describe('the bar follows the swipe direction', () => {
  afterEach(() => setUiLanguage('en'))

  it.each([
    ['en', undefined, 'right'],
    ['en', 'right', 'left'],
    ['he', undefined, 'left'],
    ['he', 'left', 'right'],
  ] as const)('%s with %s picked: Next sits and points %s', async (language, picked, side) => {
    mockSwipe = picked
    setUiLanguage(language)
    await renderPlayer('wh')
    expect(barNext()).toEqual({side, points: side})
  })

  it('English, nothing picked: a first swipe right moves Next to the left', async () => {
    await renderPlayer('wh')
    await swipe('question-pan', 200)
    await act(() => jest.advanceTimersByTime(1000))
    expect(shown()).toBe(TEXTS[1])
    expect(barNext()).toEqual({side: 'left', points: 'left'})
  })
})

describe('Flip between seen Cards', () => {
  beforeEach(() => {
    mockCardAnimation = 'flip'
  })

  it.each([
    ['Back to a seen Card', [-80, -80], 80, 0],
    ['Next to a seen Card', [-80, -80, 80], -80, 1],
  ] as const)(
    '%s: from edge-on the Card turns straight on with the incoming face on its back, and no copy of it lies flat',
    async (_move, before, dx, landsOn) => {
      await renderPlayer('pick')
      for (const x of before) await swipe('card-pan', x)
      mockHeld = []
      await swipe('card-pan', dx)
      // Land the first half and run its completion, with no frame after it.
      const half = mockHeld.splice(0)
      await act(() => half.forEach((h) => h.write()))
      await act(() => half.forEach((h) => h.done?.(true)))
      expect(mockHeld).toHaveLength(1)
      const incoming = TEXTS[landsOn]
      const faces = screen.getAllByText(incoming, {includeHiddenElements: true})
      expect(faceTurns(incoming)).toHaveLength(faces.length)
      expect(Math.abs(faceTurn(incoming))).toBe(90)
    }
  )

  it.each([
    ['Back to a seen Card', [-80, -80], 150, 0],
    ['Next to a seen Card', [-80, -80, 80], -150, 1],
  ] as const)(
    '%s: a drag past edge-on turns the incoming face in with the finger, as Full view does',
    async (_move, before, dx, landsOn) => {
      await renderPlayer('pick')
      for (const x of before) await swipe('card-pan', x)
      mockHeld = []
      await swipe('card-pan', dx)
      const incoming = TEXTS[landsOn]
      expect(Math.abs(faceTurn(incoming))).toBeLessThan(90)
      expect(Math.abs(await step(() => faceTurn(incoming)))).toBe(0)
      await step(() => undefined)
      expect(shown()).toBe(incoming)
    }
  )
  it.each([
    ['Back to a seen Card', [-80, -80], 150, 0],
    ['Next to a seen Card', [-80, -80, 80], -150, 1],
  ] as const)(
    '%s: mid-drag, finger down past halfway, the incoming face is already turning in',
    async (_move, before, dx, landsOn) => {
      await renderPlayer('pick')
      for (const x of before) await swipe('card-pan', x)
      await holdPan('card-pan', dx)
      expect(Math.abs(faceTurn(TEXTS[landsOn]))).toBeLessThan(90)
    }
  )
})

describe('Flip on the face-down Deck', () => {
  it('a Next drag turns the top Card up with the finger, the dealt Question on its face', async () => {
    mockCardAnimation = 'flip'
    await renderPlayer('pick')
    await swipe('card-pan', -80)
    expect(screen.getByLabelText(translate('a11y.pickACard'))).toBeTruthy()
    mockHeld = []
    await swipe('card-pan', -150)
    // Face-on is -360: the release goes on from where the finger left the Card, past edge-on.
    expect(cardFace()).toBeLessThan(-270)
    expect(cardFace()).toBeGreaterThan(-360)
    expect(await step(cardFace)).toBe(-360)
    expect(shown()).toBe(TEXTS[1])
  })

  it('mid-drag, finger down, the top Card is already turning up with the finger', async () => {
    mockCardAnimation = 'flip'
    await renderPlayer('pick')
    await swipe('card-pan', -80)
    await holdPan('card-pan', -150)
    expect(cardFace()).toBeLessThan(-270)
    expect(cardFace()).toBeGreaterThan(-360)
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
