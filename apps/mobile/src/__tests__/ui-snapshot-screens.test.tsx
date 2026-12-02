/**
 * UI snapshots of the app's three screens: Library (`src/app/index.tsx`), the
 * player (`src/app/play/[deck].tsx`, in each of its states) and the root layout
 * (`src/app/_layout.tsx`).
 *
 * Same contract as ui-snapshot-surfaces.test.tsx: the snapshots are regression
 * baselines for the upgraded React Native / NativeWind v5 toolchain. They cover
 * the resolved JS render, including the CSS compiled and injected by Jest;
 * native layout and rasterization still require comparison on a device.
 *
 * How much of each screen is real:
 *   - Library and the player render for real, top to bottom — every component,
 *     hook, style and NativeWind class the device renders. Only their I/O is
 *     mocked (storage, the deck manifest fetch, analytics), and only to fixed
 *     values, because a snapshot needs the same input every run.
 *   - The root layout cannot render for real. Its body is expo-router's
 *     `<Stack>`, a navigator that needs the router's own root context plus a
 *     screen registry to mount; standing that up in Jest would test
 *     expo-router, not this app. It is stubbed with a host `View` carrying the
 *     `contentStyle` the layout computes, which keeps the one pixel-relevant
 *     decision the layout makes — the themed screen-transition background —
 *     under snapshot, and drops the rest. Said plainly here rather than shipped
 *     as a hollow full-screen test.
 *
 * Two things the player's snapshot cannot show, for the same no-native-layer
 * reason as everything else in this format:
 *   - The Question's on-device fitted font size. `fitFontSize` grows the text to
 *     fill the box `onLayout` reports, and `onLayout` never fires without a
 *     native layout pass, so the size here is fit against the player's
 *     window-derived first-paint fallback box instead. Deterministic (the
 *     window is fixed under Jest), just not the size a phone lands on.
 *   - Anything gesture-driven (the card swipe, swipe-to-dismiss). Those are
 *     native recognizers; they need the e2e pass.
 *
 * Deliberately written to run under BOTH @testing-library/react-native 13 and
 * 14: `await render(...)` is a no-op on 13 and the awaited form on 14, and none
 * of the removed `UNSAFE_*` queries appear.
 */
import React from 'react'
import {act, fireEvent, render, screen} from '@testing-library/react-native'
import {GestureHandlerRootView, State} from 'react-native-gesture-handler'
import {fireGestureHandler, getByGestureTestId} from 'react-native-gesture-handler/jest-utils'
import {setColorScheme} from '@/lib/color-scheme'

import {flattenStyle, uiSnapshot} from '@/test-utils/ui-snapshot'

// Whole screens, so slower than the per-component suites; see
// settings-modal.test.tsx for why CI's shared runners need the headroom.
jest.setTimeout(30_000)

/** The `useLocalSearchParams` the player reads; set per test before rendering. */
let mockParams: Record<string, string> = {}

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

// The installed react-native-css safe-area adapter reexports the platform
// SafeAreaView; it provides insets but does not make that primitive CSS-aware.
// Use the raw native View here so this test exercises the same styling boundary
// as the device. The landing container uses explicit styles for that reason.
jest.mock('react-native-safe-area-context', () => {
  const {View} = jest.requireActual('react-native')
  return {
    useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
    SafeAreaView: View,
    SafeAreaProvider: View,
    SafeAreaInsetsContext: jest.requireActual('react').createContext(null),
  }
})

jest.mock('react-native-reanimated', () => require('@/test-utils/reanimated-mock').reanimatedMock())

// expo-image asks at import time whether the optional `expo-observe` native
// module is present, and calls `getIntegrations()` on whatever comes back. Under
// jest-expo 56 (the pre-upgrade toolchain) every native module name resolves to
// a generic stub, so that answer is a truthy object without `getIntegrations`
// and importing expo-image — which the Library does — throws. jest-expo 57
// returns undefined for an unknown module and the import is fine.
//
// expo-observe is not a dependency of this app on either branch, so `null` is
// the truthful answer, and giving the same answer on both toolchains is what
// keeps a baseline recorded on one comparable with a run on the other. Only this
// one lookup is redirected; the rest of `expo` — and all of expo-image — is real.
jest.mock('expo', () => {
  const actual = jest.requireActual('expo')
  return {
    ...actual,
    requireOptionalNativeModule: (name: string) =>
      name === 'ExpoObserve' ? null : actual.requireOptionalNativeModule(name),
  }
})

// expo-router: `useLocalSearchParams` is the player's only input, `<Link asChild>`
// renders its child (on device it clones it with an href/onPress — function props,
// which this format drops anyway), and `<Stack>` is the navigator stub described
// in the header comment.
jest.mock('expo-router', () => {
  const ReactActual = jest.requireActual('react')
  const {View} = jest.requireActual('react-native')
  return {
    __esModule: true,
    useLocalSearchParams: () => mockParams,
    useRouter: () => ({back: jest.fn(), push: jest.fn(), replace: jest.fn()}),
    Link: ({children}: {children: React.ReactNode}) => children,
    Stack: ({screenOptions}: {screenOptions?: {contentStyle?: unknown}}) =>
      ReactActual.createElement(View, {style: screenOptions?.contentStyle}),
  }
})

// The root layout imports the Tailwind entry stylesheet for Metro to compile;
// Jest compiles and injects the same stylesheet in its global setup, but still
// needs the module stub because Jest has no CSS module transform.
jest.mock('../global.css', () => ({}))

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn().mockResolvedValue(true),
  setOptions: jest.fn(),
  hideAsync: jest.fn().mockResolvedValue(true),
}))

// Offline-first (ADR-0002): the Library renders the bundled Deck numbers and
// silently reconciles with the API. An empty manifest is the offline path, and
// the one that doesn't depend on what the server happens to hold today.
jest.mock('expo-notifications', () => ({
  ...jest.requireActual('expo-notifications'),
  addNotificationResponseReceivedListener: jest.fn(() => ({remove: jest.fn()})),
  getLastNotificationResponse: jest.fn(() => null),
}))

jest.mock('@/lib/trpc', () => ({
  trpc: {
    decks: {manifest: {query: jest.fn().mockResolvedValue([])}},
    // offline, so the version gate lets the screens render
    mobile: {compatibility: {query: jest.fn().mockRejectedValue(new Error('offline'))}},
  },
}))

// The storage libs are mocked for the same reason settings-modal.test.tsx mocks
// them — their module-level caches bleed between tests — and to fixed values,
// which is what makes each screen render the same way twice.
jest.mock('@/lib/game-store', () => ({
  getStoredGame: jest.fn().mockResolvedValue('wh'),
  setStoredGame: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/tabletop-store', () => ({
  getStoredTabletopMode: jest.fn().mockResolvedValue(false),
  setStoredTabletopMode: jest.fn().mockResolvedValue(undefined),
}))

// The UI language is app-wide: these tests keep it English while the Language changes under them.
jest.mock('@/lib/i18n', () => ({...jest.requireActual('@/lib/i18n'), setUiLanguage: jest.fn()}))

jest.mock('@/lib/language-store', () => ({
  getStoredLanguage: jest.fn().mockResolvedValue(undefined),
  getStoredSecondaryLanguages: jest.fn().mockResolvedValue([]),
  setStoredLanguage: jest.fn().mockResolvedValue(undefined),
  setStoredSecondaryLanguages: jest.fn().mockResolvedValue(undefined),
}))

// The Theme Display setting is stored, and the Library restores it on mount
// (use-theme-setting.ts) — so a Dark-theme snapshot of the Library is taken by
// storing 'dark', not by poking NativeWind's observable, which the restore would
// immediately overwrite with the stored value anyway.
jest.mock('@/lib/theme-store', () => ({
  // Pin the default snapshot to light; the host machine's system appearance is
  // otherwise allowed to change the deterministic baseline.
  getStoredTheme: jest.fn().mockResolvedValue('light'),
  setStoredTheme: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/device-id', () => ({
  getDeviceId: jest.fn().mockResolvedValue('ui-snapshot-device'),
}))

// No answer leaves the machine during a snapshot run.
jest.mock('@/lib/answer-transport', () => ({
  send: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/observability', () => ({
  initObservability: jest.fn(),
  posthog: null,
}))

jest.mock('@whocards/observability', () => {
  const actual = jest.requireActual('@whocards/observability')
  return {...actual, identify: jest.fn(), trackEvent: jest.fn()}
})

jest.mock('@whocards/observability/events', () => {
  const actual = jest.requireActual('@whocards/observability/events')
  return {...actual, track: jest.fn()}
})

import {getDeck} from '@whocards/decks'
import {SHEET_CLOSE_MS} from '@/components/settings-modal'
import {NATIVE_LANGUAGE_NAMES, translate} from '@/lib/i18n'
import {getStoredGame} from '@/lib/game-store'
import {getStoredLanguage} from '@/lib/language-store'
import {setStoredCardAnimation} from '@/lib/card-animation-store'
import {getStoredTabletopMode} from '@/lib/tabletop-store'
import {getStoredTheme} from '@/lib/theme-store'

import RootLayout from '../app/_layout'
import LandingScreen, {libraryContainerStyle} from '../app/index'
import PlayScreen from '../app/play/[deck]'

/** Every screen sits under the root layout's gesture root on device. */
const Root = ({children}: {children: React.ReactNode}) => (
  <GestureHandlerRootView>{children}</GestureHandlerRootView>
)

const renderUi = async (ui: React.ReactElement) => await render(ui, {wrapper: Root})

/** The transform of the nearest animated view above `text`. */
const rotation = (text: string) => {
  for (let node = screen.getByText(text).parent; node; node = node.parent) {
    if (node.props.testID === 'language-swap') continue
    const transform = flattenStyle(node.props.style)?.transform
    if (Array.isArray(transform)) return transform
  }
  return undefined
}

// The safe-area adapter's SafeAreaView ignores className, so the Library's
// container spacing lives in explicit styles. Find the container by its own
// testID (not by the values under test) and pin the whole style object.
const librarySafeAreaStyle = () => flattenStyle(screen.getByTestId('library-safe-area').props.style)

/**
 * Let the screen finish arriving. Both screens run their entrance behind a
 * short real timer (the Library's splash handoff waits 120 ms for layout and
 * insets to settle), and the animations themselves are already settled by the
 * reanimated mock, so one flushed beat past the longest of those timers leaves
 * a screen that is done moving.
 */
const settle = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 250))
  })
}

/** Stage changes from the in-play Settings sheet apply once it has closed. */
const settleSheetClose = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, SHEET_CLOSE_MS + 250))
  })
}

/** Closes the in-play Settings sheet the way a swipe down does. */
const closeSheet = () => fireEvent.press(screen.getByLabelText('dismiss'))

/** Picks a View on the in-play Settings sheet's Gameplay page and lets it apply. */
const pickView = async (view: 'Card' | 'Full') => {
  // The sheet opens on its Gameplay page in play.
  await fireEvent.press(screen.getByLabelText('open settings'))
  await fireEvent.press(await screen.findByLabelText(`View: ${view}`))
  await closeSheet()
  await settleSheetClose()
}

/** A drag of `translationX` points across the Question, then a release. */
const swipe = (translationX: number) =>
  act(() =>
    fireGestureHandler(getByGestureTestId('question-pan'), [
      {state: State.BEGAN},
      {state: State.ACTIVE, translationX},
      {state: State.END, translationX},
    ])
  )

beforeEach(async () => {
  mockParams = {}
  // The Deck engine shuffles with Math.random; a snapshot needs one deal.
  jest.spyOn(Math, 'random').mockReturnValue(0.42)
  await act(() => setColorScheme('light'))
})

// The colour scheme itself is reset globally in jest.setup.ts.
afterEach(() => {
  jest.restoreAllMocks()
})

/** The Library's entrance waits for its logo to display, which jest never reports; this outlasts the fallback. */
const settleLibrary = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
  })
}

describe('Library screen', () => {
  it('renders the Library screen', async () => {
    await renderUi(<LandingScreen />)
    await screen.findByLabelText('Play')
    expect(librarySafeAreaStyle()).toEqual(libraryContainerStyle)
    await settleLibrary()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })

  it('renders the Library screen in the Dark Theme Display setting', async () => {
    jest.mocked(getStoredTheme).mockResolvedValueOnce('dark')
    await renderUi(<LandingScreen />)
    await screen.findByLabelText('Play')
    await settleLibrary()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })
})

const actualI18n = jest.requireActual<{setUiLanguage: (language: string) => void}>('@/lib/i18n')

/** The direction nearest a node, which sets the way its row runs. */
const directionOf = (node: ReturnType<typeof screen.getByText> | null) => {
  for (; node; node = node.parent) {
    const own = flattenStyle(node.props.style)?.direction
    if (own) return own
  }
  return undefined
}

describe('Library screen — right to left in a right-to-left UI Language (issue #487)', () => {
  afterEach(async () => {
    await act(() => actualI18n.setUiLanguage('en'))
  })

  it.each([
    ['English', 'en', 'ltr'],
    ['Hebrew', 'he', 'rtl'],
  ] as const)('in %s: Play and Settings lead with their icon', async (_name, language, dir) => {
    await act(() => actualI18n.setUiLanguage(language))
    await renderUi(<LandingScreen />)
    const play = await screen.findByText(translate('home.play'))
    expect(directionOf(play)).toBe(dir)
    expect(directionOf(screen.getByText(translate('home.settings')))).toBe(dir)
    // The glyph's gap follows it to the label's side.
    const [glyph] = play.parent!.queryAll(
      (node) => flattenStyle(node.props.style)?.fontFamily === 'ionicons'
    )
    expect(flattenStyle(glyph.props.style)).toMatchObject({marginEnd: 8})
  })
})

describe('Play screen', () => {
  it('renders a Question', async () => {
    // `?q=` opens the classic player at that Question in natural order instead
    // of shuffling (ADR-0003) — which is also what makes it snapshottable.
    mockParams = {deck: 'library', q: '1'}
    await renderUi(<PlayScreen />)
    await screen.findByLabelText('exit deck')
    await settle()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })

  it('renders a Question in the Dark Theme Display setting', async () => {
    mockParams = {deck: 'library', q: '1'}
    jest.mocked(getStoredTheme).mockResolvedValueOnce('dark')
    await renderUi(<PlayScreen />)
    await screen.findByLabelText('exit deck')
    await settle()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })

  it('renders the Pick a Card deck before a deal', async () => {
    mockParams = {deck: 'library'}
    jest.mocked(getStoredGame).mockResolvedValueOnce('pick')
    await renderUi(<PlayScreen />)
    await screen.findByLabelText('exit deck')
    await settle()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })

  it('applies a Tabletop mode change from the in-play Settings sheet on close, keeping the Question (issue #197)', async () => {
    mockParams = {deck: 'library', q: '1'}
    const question = getDeck('library')?.questions['1']?.en ?? ''
    await renderUi(<PlayScreen />)
    await settle()
    // The mirrored half is hidden from screen readers, so count hidden nodes too.
    expect(screen.getAllByText(question, {includeHiddenElements: true})).toHaveLength(1)
    await fireEvent.press(screen.getByLabelText('open settings'))
    jest.mocked(getStoredTabletopMode).mockResolvedValueOnce(true)
    await closeSheet()
    await settleSheetClose()
    expect(screen.getAllByText(question, {includeHiddenElements: true})).toHaveLength(2)
  })

  it('with Card animation Flip, turns the Question over on Next and back on Back, coming to rest face-on (issue #456)', async () => {
    mockParams = {deck: 'library', q: '1'}
    await setStoredCardAnimation('flip')
    const questions = getDeck('library')?.questions
    await renderUi(<PlayScreen />)
    await settle()
    await fireEvent.press(screen.getByLabelText('next question'))
    await settle()
    const second = questions?.['2']?.en ?? ''
    expect(rotation(second)).toContainEqual({rotateY: '0deg'})
    await fireEvent.press(screen.getByLabelText('previous question'))
    await settle()
    expect(rotation(questions?.['1']?.en ?? '')).toContainEqual({rotateY: '0deg'})
    expect(screen.queryByText(second)).toBeNull()
  })

  it('with Card animation Flip, a swipe turns the Question over only past the threshold', async () => {
    mockParams = {deck: 'library', q: '1'}
    await setStoredCardAnimation('flip')
    const questions = getDeck('library')?.questions
    const first = questions?.['1']?.en ?? ''
    await renderUi(<PlayScreen />)
    await settle()
    await swipe(-40)
    await settle()
    expect(rotation(first)).toContainEqual({rotateY: '0deg'})
    await swipe(-100)
    await settle()
    expect(rotation(questions?.['2']?.en ?? '')).toContainEqual({rotateY: '0deg'})
  })

  it('disables Back on the first Card and enables it once there is one behind', async () => {
    mockParams = {deck: 'library'}
    await renderUi(<PlayScreen />)
    await settle()
    expect(screen.getByLabelText('previous question').props.accessibilityState).toEqual({
      disabled: true,
    })
    await fireEvent.press(screen.getByLabelText('next question'))
    await settle()
    expect(screen.getByLabelText('previous question').props.accessibilityState).toBeUndefined()
  })

  it('moves on with a tap anywhere on the Question', async () => {
    mockParams = {deck: 'library', q: '1'}
    await setStoredCardAnimation('slide')
    const questions = getDeck('library')?.questions
    await renderUi(<PlayScreen />)
    await settle()
    await act(() =>
      fireGestureHandler(getByGestureTestId('question-tap'), [
        {state: State.BEGAN},
        {state: State.ACTIVE},
        {state: State.END},
      ])
    )
    await settle()
    expect(screen.getByText(questions?.['2']?.en ?? '')).toBeTruthy()
  })

  it('switches Game once the in-play Settings sheet closes, keeping the Question both ways', async () => {
    mockParams = {deck: 'library', q: '1'}
    const question = getDeck('library')?.questions['1']?.en ?? ''
    await renderUi(<PlayScreen />)
    await settle()
    await pickView('Card')
    // The Question is now a dealt Card: Next puts it down to the draw.
    expect(screen.getByText(question)).toBeTruthy()
    await fireEvent.press(screen.getByLabelText('next question'))
    expect(screen.getByLabelText('Pick a card')).toBeTruthy()
    await pickView('Full')
    expect(screen.getByText(question)).toBeTruthy()
    expect(screen.queryByLabelText('Pick a card')).toBeNull()
  })

  it("keeps a link's language when the in-play Settings sheet closes unchanged (issue #197)", async () => {
    const deck = getDeck('library')
    const [stored = '', linked = ''] = deck?.languages ?? []
    mockParams = {deck: 'library', q: '1', lang: linked}
    jest.mocked(getStoredLanguage).mockResolvedValue(stored)
    await renderUi(<PlayScreen />)
    await settle()
    const linkedQuestion = deck?.questions['1']?.[linked] ?? ''
    expect(screen.getByText(linkedQuestion)).toBeTruthy()
    await fireEvent.press(screen.getByLabelText('open settings'))
    await settle()
    await closeSheet()
    await settle()
    expect(screen.getByText(linkedQuestion)).toBeTruthy()
  })

  it("applies a pick of the stored language over a link's language while the sheet is open (issue #197)", async () => {
    const deck = getDeck('library')
    const [stored = '', linked = ''] = deck?.languages ?? []
    mockParams = {deck: 'library', q: '1', lang: linked}
    jest.mocked(getStoredLanguage).mockResolvedValue(stored)
    await renderUi(<PlayScreen />)
    await settle()
    await fireEvent.press(screen.getByLabelText('open settings'))
    await fireEvent.press(await screen.findByLabelText('Back to Settings'))
    await fireEvent.press(screen.getByLabelText('Language'))
    await settle()
    await fireEvent.press(screen.getByLabelText(NATIVE_LANGUAGE_NAMES[stored] ?? stored))
    await settle()
    expect(screen.getByText(deck?.questions['1']?.[stored] ?? '')).toBeTruthy()
    await closeSheet()
    await settleSheetClose()
    expect(screen.getByText(deck?.questions['1']?.[stored] ?? '')).toBeTruthy()
  })

  it('renders the unknown-Deck message', async () => {
    mockParams = {deck: 'no-such-deck'}
    await renderUi(<PlayScreen />)
    await screen.findByText('Deck not found.')
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })
})

describe('Root layout', () => {
  // Only the themed screen-transition background is under test here; see the
  // header comment for why the navigator itself is stubbed.
  it('renders the screen-transition background', async () => {
    await render(<RootLayout />)
    await settle()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })

  it('renders the screen-transition background in Dark', async () => {
    await act(() => setColorScheme('dark'))
    await render(<RootLayout />)
    await settle()
    expect(uiSnapshot(screen)).toMatchSnapshot()
  })
})
