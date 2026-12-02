import React from 'react'
import {Ionicons} from '@expo/vector-icons'
import {Dimensions, Linking, Platform, StyleSheet} from 'react-native'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'

jest.setTimeout(20_000)

// A large-screen Android's status bar and taskbar.
const mockInsets = {top: 200, bottom: 200, left: 0, right: 0}
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => mockInsets,
}))

jest.mock('@/lib/game-store', () => ({
  getStoredGame: jest.fn().mockResolvedValue('wh'),
  setStoredGame: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/notification-store', () => ({
  DAILY_HOUR: 18,
  getDailySetting: jest.fn(),
  notificationsAllowed: jest.fn(),
  openNotificationSetting: jest.fn().mockResolvedValue(undefined),
  refillDailyQuestions: jest.fn().mockResolvedValue(undefined),
  setDailySetting: jest.fn().mockResolvedValue(undefined),
}))
jest.mock('@/lib/card-animation-store', () => ({
  getStoredCardAnimation: jest.fn().mockResolvedValue('slide'),
  setStoredCardAnimation: jest.fn().mockResolvedValue(undefined),
}))
jest.mock('@/lib/swipe-direction-store', () => ({
  getStoredSwipeDirection: jest.fn().mockResolvedValue(undefined),
  setStoredSwipeDirection: jest.fn().mockResolvedValue(undefined),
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

jest.mock('@whocards/observability/events', () => {
  const actual = jest.requireActual('@whocards/observability/events')
  return {...actual, track: jest.fn()}
})

import {track} from '@whocards/observability/events'
import {SettingsModal} from '../components/settings-modal'
import {setUiLanguage, translate} from '../lib/i18n'
import {resolvedStyle} from '../test-utils/resolved-style'
import {getStoredGame, setStoredGame} from '../lib/game-store'
import {
  getStoredLanguage,
  getStoredSecondaryLanguages,
  setStoredLanguage,
  setStoredSecondaryLanguages,
} from '../lib/language-store'
import {
  getDailySetting,
  notificationsAllowed,
  openNotificationSetting,
  setDailySetting,
} from '../lib/notification-store'
import {setStoredCardAnimation} from '../lib/card-animation-store'
import {getStoredTabletopMode, setStoredTabletopMode} from '../lib/tabletop-store'
import {getStoredSwipeDirection, setStoredSwipeDirection} from '../lib/swipe-direction-store'

const mockedGetStoredGame = jest.mocked(getStoredGame)
const mockedSetStoredGame = jest.mocked(setStoredGame)
const mockedGetStoredTabletopMode = jest.mocked(getStoredTabletopMode)
const mockedSetStoredTabletopMode = jest.mocked(setStoredTabletopMode)
const mockedGetStoredLanguage = jest.mocked(getStoredLanguage)
const mockedGetStoredSecondaryLanguages = jest.mocked(getStoredSecondaryLanguages)
const mockedSetStoredLanguage = jest.mocked(setStoredLanguage)
const mockedSetStoredSecondaryLanguages = jest.mocked(setStoredSecondaryLanguages)
const mockedTrack = jest.mocked(track)

beforeEach(() => {
  jest.clearAllMocks()
  mockedGetStoredGame.mockResolvedValue('wh')
  mockedGetStoredTabletopMode.mockResolvedValue(false)
  jest.mocked(getStoredSwipeDirection).mockResolvedValue(undefined)
  mockedGetStoredLanguage.mockResolvedValue(undefined)
  mockedGetStoredSecondaryLanguages.mockResolvedValue([])
  jest.mocked(getDailySetting).mockResolvedValue({enabled: true, hour: 18, minute: 0})
  jest.mocked(notificationsAllowed).mockResolvedValue(true)
})

const renderModal = (overrides: Partial<React.ComponentProps<typeof SettingsModal>> = {}) =>
  render(
    <SettingsModal
      visible
      onClose={() => {}}
      deckSlug="library"
      languages={['en', 'he']}
      theme="system"
      onSelectTheme={() => {}}
      {...overrides}
    />
  )

/** The sheet as a play screen passes it, opening or closing, with or without a start page. */
const sheet = (visible: boolean, startPage?: 'gameplay') => (
  <SettingsModal
    visible={visible}
    startPage={startPage}
    onClose={() => {}}
    deckSlug="library"
    languages={['en', 'he']}
    theme="system"
    onSelectTheme={() => {}}
  />
)

const selected = (label: string) => screen.getByLabelText(label).props.accessibilityState.selected

/** The one thing a segment draws (getByText throws on more): text, or an Ionicon's glyph. */
const drawn = (label: string) => within(screen.getByLabelText(label)).getByText(/./)
const glyph = (icon: keyof typeof Ionicons.glyphMap) =>
  String.fromCodePoint(Number(Ionicons.glyphMap[icon]))

/** What a screen reader's double-tap on a native switch does. */
const toggle = (label: string) =>
  fireEvent(screen.getByLabelText(label), 'accessibilityAction', {
    nativeEvent: {actionName: 'activate'},
  })

/** Pushes the Gameplay page, where the Game and the Card's Display settings live. */
const openGameplay = async () => {
  await fireEvent.press(await screen.findByLabelText('Gameplay'))
}

/** The page holding a row: the nearest view that sets whether its page takes touches. */
const pageOf = (label: string) => {
  let node = screen.getByLabelText(label, {includeHiddenElements: true}).parent
  while (node && !['none', 'auto'].includes(node.props.pointerEvents)) node = node.parent
  return node
}

/** The opacity of the header holding a title: the nearest view that sets whether it takes touches. */
const headerOpacity = (node: ReturnType<typeof screen.getByText>) => {
  let layer: typeof node | null = node
  while (layer && !['none', 'auto'].includes(layer.props.pointerEvents)) layer = layer.parent
  return resolvedStyle(layer!).opacity
}
const settingsTitle = async () =>
  headerOpacity(await screen.findByText('Settings', {includeHiddenElements: true}))
const gameplayTitle = () =>
  headerOpacity(screen.getByLabelText('Back to Settings', {includeHiddenElements: true}))

/** The pointerEvents of the page holding a row: 'none' while that page can't take touches. */
const pageTouches = (label: string) => pageOf(label)?.props.pointerEvents

/** Lays out the page holding a row at `height`, as the device would. */
const layout = (label: string, height: number) =>
  fireEvent(pageOf(label)!, 'layout', {nativeEvent: {layout: {width: 400, height}}})

/** The height the pages give the sheet. */
const sheetHeight = () => resolvedStyle(pageOf('Gameplay')!.parent!).height

/** The font a row's text resolves to; the last match is the open page's. */
const face = (text: string) =>
  resolvedStyle(screen.getAllByText(text, {includeHiddenElements: true}).at(-1)!).fontFamily

/** What a row that opens a page shows, and reads out, as its current value. */
const value = (label: string) => screen.getByLabelText(label).props.accessibilityValue?.text

/** Opens a row's page of languages and picks one, which goes back. */
const pick = async (row: string, option: string) => {
  await fireEvent.press(await screen.findByLabelText(row))
  await fireEvent.press(screen.getByLabelText(option))
}

const HIDDEN = {includeHiddenElements: true}

/** A segment's height; it has no vertical padding, so this is all of it. */
const segmentHeight = (label: string) => {
  const style = resolvedStyle(screen.getByLabelText(label))
  expect(style.paddingTop ?? style.paddingBlock ?? 0).toBe(0)
  return style.height
}

const checked = (label: string) => screen.getByLabelText(label).props.accessibilityState.checked

describe('SettingsModal — Settings and its Gameplay page', () => {
  it('shows Language, Gameplay, Theme and Daily question, and the rest under Gameplay', async () => {
    await renderModal()
    await screen.findByText('Settings')
    expect(value('Language')).toBe('English')
    expect(value('Gameplay')).toBe('Full')
    expect(screen.getByLabelText('Theme: System')).toBeTruthy()
    expect(screen.getByLabelText('Daily question')).toBeTruthy()
    expect(screen.getByLabelText('Send feedback')).toBeTruthy()
    expect(screen.queryByLabelText('Tabletop mode')).toBeNull()
    await openGameplay()
    expect(screen.getByText('Gameplay')).toBeTruthy()
    expect(
      screen.getAllByLabelText(/^View: /).map((option) => option.props.accessibilityLabel)
    ).toEqual(['View: Card', 'View: Full'])
    expect(selected('View: Full')).toBe(true)
    expect(value('Second language')).toBe('None')
    expect(screen.queryByLabelText('Remove second language')).toBeNull()
    expect(screen.getByLabelText('Tabletop mode')).toBeTruthy()
    expect(screen.getByLabelText('Card animation: Slide')).toBeTruthy()
    expect(screen.queryByLabelText('Theme: System')).toBeNull()
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(screen.getByLabelText('Theme: System')).toBeTruthy()
  })

  it('opens on its start page with Settings one Back away, every time, and on Settings without one', async () => {
    const {rerender} = await render(sheet(true, 'gameplay'))
    expect(await screen.findByLabelText('Tabletop mode')).toBeTruthy()
    expect(screen.queryByLabelText('Theme: System')).toBeNull()
    await layout('Gameplay', 700)
    await layout('Tabletop mode', 300)
    expect(sheetHeight()).toBe(300)
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(screen.getByLabelText('Theme: System')).toBeTruthy()
    await rerender(sheet(false, 'gameplay'))
    await rerender(sheet(true, 'gameplay'))
    expect(screen.getByLabelText('Tabletop mode')).toBeTruthy()
    await rerender(sheet(false))
    await rerender(sheet(true))
    expect(screen.getByLabelText('Theme: System')).toBeTruthy()
    expect(screen.queryByLabelText('Tabletop mode')).toBeNull()
  })

  it('describes what the Gameplay row holds under its label, beside the View it shows', async () => {
    await renderModal()
    // The row's text sits behind its button, hidden from screen readers, which read the button.
    const hint = await screen.findByText(translate('settings.gameplayHint'), HIDDEN)
    expect(within(hint.parent!).getByText('Gameplay', HIDDEN)).toBeTruthy()
    expect(value('Gameplay')).toBe('Full')
  })

  it('reflects the loaded Game, Theme and languages', async () => {
    mockedGetStoredGame.mockResolvedValue('pick')
    mockedGetStoredLanguage.mockResolvedValue('he')
    mockedGetStoredSecondaryLanguages.mockResolvedValue(['en'])
    await renderModal({theme: 'dark'})
    await waitFor(() => expect(value('Language')).toBe('עברית'))
    expect(selected('Theme: Dark')).toBe(true)
    expect(value('Gameplay')).toBe('Card')
    await openGameplay()
    expect(selected('View: Card')).toBe(true)
    expect(value('Second language')).toBe('English')
    expect(screen.getByLabelText('Remove second language')).toBeTruthy()
  })

  it('shows a single-language deck its Language without a page to pick from, and no second language', async () => {
    await renderModal({languages: ['en']})
    await screen.findByText('English')
    expect(screen.queryByLabelText('Language')).toBeNull()
    await openGameplay()
    expect(screen.queryByLabelText(/Second language/)).toBeNull()
  })

  it('shows no X, and closes from the sheet itself and from the screen reader', async () => {
    const onClose = jest.fn()
    await renderModal({onClose})
    const title = await screen.findByText('Settings')
    expect(screen.queryByLabelText('close')).toBeNull()
    await fireEvent.press(screen.getByLabelText('dismiss'))
    await fireEvent(title, 'accessibilityAction', {nativeEvent: {actionName: 'close'}})
    await fireEvent(title, 'accessibilityEscape')
    await openGameplay()
    await fireEvent(screen.getByLabelText('Back to Settings'), 'accessibilityAction', {
      nativeEvent: {actionName: 'close'},
    })
    expect(onClose).toHaveBeenCalledTimes(4)
  })

  it.each([
    ['android', 1],
    ['ios', 0],
  ] as const)('on %s, reports the sheet gone once it has hidden: %i time(s)', async (os, calls) => {
    const platform = jest.replaceProperty(Platform, 'OS', os)
    const onGone = jest.fn()
    const {rerender} = await renderModal({onGone})
    expect(onGone).not.toHaveBeenCalled()
    await rerender(
      <SettingsModal
        visible={false}
        onClose={() => {}}
        onGone={onGone}
        deckSlug="library"
        languages={['en', 'he']}
        theme="system"
        onSelectTheme={() => {}}
      />
    )
    expect(onGone).toHaveBeenCalledTimes(calls)
    platform.restore()
  })

  it('re-reads stored settings on every open, so a change made in another sheet shows', async () => {
    const {rerender} = await renderModal({visible: false})
    mockedGetStoredTabletopMode.mockResolvedValue(true)
    mockedGetStoredLanguage.mockResolvedValue('he')
    const props = {
      onClose: () => {},
      deckSlug: 'library',
      languages: ['en', 'he'],
      theme: 'system' as const,
      onSelectTheme: () => {},
    }
    await rerender(<SettingsModal visible {...props} />)
    await waitFor(() => expect(value('Language')).toBe('עברית'))
    await openGameplay()
    expect(checked('Tabletop mode')).toBe(true)
  })
})

describe('SettingsModal — View (the Game)', () => {
  it('stores a View pick as its Game and reports it, in play too', async () => {
    const onSelectGame = jest.fn()
    await renderModal({onSelectGame})
    await openGameplay()
    await fireEvent.press(screen.getByLabelText('View: Card'))
    expect(mockedSetStoredGame).toHaveBeenCalledWith('pick')
    expect(onSelectGame).toHaveBeenCalledWith('pick')
    expect(mockedTrack).toHaveBeenCalledWith({
      name: 'game_changed',
      props: {from: 'wh', to: 'pick'},
    })
    expect(selected('View: Card')).toBe(true)
    await fireEvent.press(screen.getByLabelText('View: Card'))
    expect(onSelectGame).toHaveBeenCalledTimes(1)
    await fireEvent.press(screen.getByLabelText('View: Full'))
    expect(onSelectGame).toHaveBeenLastCalledWith('wh')
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(value('Gameplay')).toBe('Full')
  })

  it('shows the Game on screen over the stored one (a deep link always opens Full)', async () => {
    mockedGetStoredGame.mockResolvedValue('pick')
    await renderModal({currentGame: 'wh'})
    await waitFor(() => expect(value('Gameplay')).toBe('Full'))
    await openGameplay()
    expect(selected('View: Full')).toBe(true)
  })
})

describe('SettingsModal — languages, one picker each', () => {
  it("writes each language's name in its own script's face, whatever the app's Language", async () => {
    await renderModal({languages: ['en', 'he', 'jp', 'zh', 'sr']})
    await fireEvent.press(await screen.findByLabelText('Language'))
    expect(face('עברית')).toBe('noto-sans-hebrew')
    expect(face('日本語')).toBe('noto-sans-japanese')
    expect(face('中文')).toBe('noto-sans-chinese')
    expect(face('Српски')).toBe('golos-text')
    expect(face('English')).toBe('golos-text')
  })

  it('applies + persists a primary pick and tracks LANGUAGE_CHANGED', async () => {
    await renderModal()
    await fireEvent.press(await screen.findByLabelText('Language'))
    // Every language is a row of its own page: no popup menu for iOS to clip.
    expect(screen.getByText('Language')).toBeTruthy()
    expect(selected('English')).toBe(true)
    await fireEvent.press(screen.getByLabelText('עברית'))
    expect(mockedSetStoredLanguage).toHaveBeenCalledWith('library', 'he')
    expect(mockedTrack).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'language_changed',
        props: expect.objectContaining({deck_id: 'library', from: 'en', to: 'he'}),
      })
    )
    // The pick goes back to Settings, showing it.
    expect(value('Language')).toBe('עברית')
    await fireEvent.press(screen.getByLabelText('Language'))
    expect(selected('עברית')).toBe(true)
  })

  it('turns the second language on by picking one, and off with its x, tracking each', async () => {
    await renderModal({languages: ['en', 'he', 'es']})
    await openGameplay()
    await fireEvent.press(screen.getByLabelText('Second language'))
    expect(screen.getByLabelText('Back to Gameplay')).toBeTruthy()
    // The Card's Language is never offered as its own second language.
    expect(screen.queryByLabelText('English')).toBeNull()
    expect(selected('None')).toBe(true)
    await fireEvent.press(screen.getByLabelText('עברית'))
    expect(mockedSetStoredSecondaryLanguages).toHaveBeenLastCalledWith('library', ['he'])
    expect(mockedTrack).toHaveBeenCalledWith({
      name: 'secondary_languages_changed',
      props: {deck_id: 'library', secondary: ['he']},
    })
    expect(value('Second language')).toBe('עברית')
    await fireEvent.press(screen.getByLabelText('Second language'))
    // On, the list holds only languages: the x is the way off.
    expect(screen.queryByLabelText('None')).toBeNull()
    await fireEvent.press(screen.getByLabelText('Español'))
    expect(mockedSetStoredSecondaryLanguages).toHaveBeenLastCalledWith('library', ['es'])
    // The x is its own button on its grey circle, never inside the row's, so a screen reader can reach it.
    const x = screen.getByLabelText('Remove second language')
    expect(resolvedStyle(x)).toMatchObject({
      backgroundColor: expect.any(String),
      borderRadius: expect.any(Number),
    })
    expect(screen.getByLabelText('Second language').children).toEqual([])
    await fireEvent.press(screen.getByLabelText('Remove second language'))
    expect(mockedSetStoredSecondaryLanguages).toHaveBeenLastCalledWith('library', [])
    expect(mockedTrack).toHaveBeenLastCalledWith({
      name: 'secondary_languages_changed',
      props: {deck_id: 'library', secondary: []},
    })
    expect(value('Second language')).toBe('None')
    expect(screen.queryByLabelText('Remove second language')).toBeNull()
  })

  it('clears the second language when it becomes the primary', async () => {
    await renderModal({languages: ['en', 'he', 'es']})
    await openGameplay()
    await pick('Second language', 'עברית')
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    await pick('Language', 'עברית')
    expect(mockedSetStoredSecondaryLanguages).toHaveBeenLastCalledWith('library', [])
    await openGameplay()
    expect(value('Second language')).toBe('None')
    await fireEvent.press(screen.getByLabelText('Second language'))
    expect(screen.queryByLabelText('עברית')).toBeNull()
    expect(screen.getByLabelText('English')).toBeTruthy()
  })

  it("shows a shared link's language over the stored one and reports a pick of the stored one", async () => {
    mockedGetStoredLanguage.mockResolvedValue('en')
    const onSelectLanguage = jest.fn()
    await renderModal({currentLanguage: 'he', onSelectLanguage})
    await waitFor(() => expect(value('Language')).toBe('עברית'))
    await pick('Language', 'English')
    expect(onSelectLanguage).toHaveBeenCalledWith('en')
  })

  it('keeps a Game pick while the play screen applies a Language pick live', async () => {
    const props = {currentGame: 'wh', currentLanguage: 'en'} as const
    const view = await renderModal(props)
    await openGameplay()
    await fireEvent.press(screen.getByLabelText('View: Card'))
    await view.rerender(
      <SettingsModal
        visible
        onClose={() => {}}
        deckSlug="library"
        languages={['en', 'he']}
        theme="system"
        onSelectTheme={() => {}}
        {...props}
        currentLanguage="he"
      />
    )
    expect(selected('View: Card')).toBe(true)
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(value('Language')).toBe('עברית')
  })
})

describe('SettingsModal — inline controls', () => {
  it('switches Theme', async () => {
    const onSelectTheme = jest.fn()
    await renderModal({onSelectTheme})
    await fireEvent.press(await screen.findByLabelText('Theme: Dark'))
    expect(onSelectTheme).toHaveBeenCalledWith('dark')
  })

  it('picks Slide or Flip and stores the choice', async () => {
    await renderModal()
    await openGameplay()
    await fireEvent.press(await screen.findByLabelText('Card animation: Flip'))
    expect(setStoredCardAnimation).toHaveBeenLastCalledWith('flip')
    expect(mockedTrack).toHaveBeenCalledWith({
      name: 'card_animation_changed',
      props: {animation: 'flip'},
    })
    expect(selected('Card animation: Flip')).toBe(true)
    await fireEvent.press(screen.getByLabelText('Card animation: Slide'))
    expect(setStoredCardAnimation).toHaveBeenLastCalledWith('slide')
  })

  it('shows the Language’s swipe until one is picked, then stores the pick', async () => {
    await renderModal()
    await openGameplay()
    expect(selected('Swipe left for the next card')).toBe(true)
    await fireEvent.press(screen.getByLabelText('Swipe right for the next card'))
    expect(setStoredSwipeDirection).toHaveBeenLastCalledWith('right')
    expect(selected('Swipe right for the next card')).toBe(true)
    expect(selected('Swipe left for the next card')).toBe(false)
  })

  it('shows each swipe option as the toolbar chevron pointing its way, with no drawn words', async () => {
    await renderModal()
    await openGameplay()
    expect(drawn('Swipe left for the next card')).toHaveTextContent(glyph('chevron-back'))
    expect(drawn('Swipe right for the next card')).toHaveTextContent(glyph('chevron-forward'))
  })

  it('draws every segmented control one height, and the Gameplay ones in equal segments', async () => {
    await renderModal()
    await screen.findByLabelText('Theme: System')
    const themeHeight = segmentHeight('Theme: System')
    expect(themeHeight).toBeGreaterThan(0)
    await openGameplay()
    for (const label of [
      'View: Card',
      'View: Full',
      'Card animation: Slide',
      'Card animation: Flip',
      'Swipe left for the next card',
      'Swipe right for the next card',
    ])
      expect(segmentHeight(label)).toBe(themeHeight)
    // Each text segment holds a zero-height bold copy of every label in its control, so all are as wide as the widest.
    for (const [segment, labels] of [
      ['View: Card', ['Card', 'Full']],
      ['View: Full', ['Card', 'Full']],
      ['Card animation: Slide', ['Slide', 'Flip']],
      ['Card animation: Flip', ['Slide', 'Flip']],
    ] as const)
      for (const text of labels) {
        const copies = within(screen.getByLabelText(segment))
          .getAllByText(text, HIDDEN)
          .map((node) => resolvedStyle(node))
          .filter((style) => style.height === 0)
        expect(copies).toEqual([expect.objectContaining({fontWeight: expect.anything()})])
      }
  })

  it('shows a stored swipe pick', async () => {
    jest.mocked(getStoredSwipeDirection).mockResolvedValue('right')
    await renderModal()
    await openGameplay()
    await waitFor(() => expect(selected('Swipe right for the next card')).toBe(true))
  })

  it('sizes the sheet to the page on screen, not the tallest page, in both directions', async () => {
    await renderModal()
    await screen.findByLabelText('Gameplay')
    await layout('Gameplay', 300)
    expect(sheetHeight()).toBe(300)
    await fireEvent.press(screen.getByLabelText('Language'))
    await layout('עברית', 700)
    expect(sheetHeight()).toBe(700)
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(sheetHeight()).toBe(300)
  })

  // The test window is 1334 tall: 80% is 1067.2; less the insets, the drag handle and padding (64) and the Header (40) leaves 830.
  it.each([
    ['android', 830],
    ['ios', 1334 * 0.8],
  ] as const)(
    'on %s, caps the rows so the whole sheet fits between the system bars: %d',
    async (os, max) => {
      const platform = jest.replaceProperty(Platform, 'OS', os)
      await renderModal()
      // The ScrollView holds the pager, which holds the pages.
      let rows = pageOf('Gameplay')!.parent
      while (rows && resolvedStyle(rows).maxHeight === undefined) rows = rows.parent
      await fireEvent(rows!, 'layout', {
        nativeEvent: {layout: {x: 0, y: 40, width: 400, height: 500}},
      })
      expect(resolvedStyle(rows!).maxHeight).toBe(max)
      platform.restore()
    }
  )

  it('lets the Gameplay page take touches only once it has slid in, so a quick second tap flips nothing', async () => {
    const slides: ((finished: boolean) => void)[] = []
    const withTiming = jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation((toValue, _config, callback) => {
        if (callback) slides.push(callback)
        return toValue
      })
    await renderModal()
    await openGameplay()
    expect(pageTouches('Tabletop mode')).toBe('none')
    await act(() => slides.at(-1)?.(true))
    expect(pageTouches('Tabletop mode')).toBe('auto')
    expect(mockedSetStoredTabletopMode).not.toHaveBeenCalled()
    withTiming.mockRestore()
  })

  it('fades each title with its page, so a new title shows only once the slide is past halfway, both ways', async () => {
    let progress = 0
    const withTiming = jest.spyOn(Reanimated, 'withTiming').mockImplementation(() => progress)
    await renderModal()
    expect(await settingsTitle()).toBe(1)
    progress = 0.25
    await openGameplay()
    expect(await settingsTitle()).toBe(0.5)
    expect(gameplayTitle()).toBe(0)
    progress = 0.75
    await fireEvent.press(screen.getByLabelText('Back to Settings'))
    expect(gameplayTitle()).toBe(0.5)
    expect(await settingsTitle()).toBe(0)
    withTiming.mockRestore()
  })

  it('flips Tabletop mode, persists it, and tracks it with no deck_id (global setting)', async () => {
    await renderModal()
    await openGameplay()
    await toggle('Tabletop mode')
    expect(mockedSetStoredTabletopMode).toHaveBeenCalledWith(true)
    expect(mockedTrack).toHaveBeenCalledWith({
      name: 'tabletop_mode_changed',
      props: {enabled: true},
    })
    expect(screen.getByLabelText('Tabletop mode').props.accessibilityState).toEqual({checked: true})
  })
})

describe('SettingsModal — Daily question (issues #361, #364)', () => {
  it('turning it off disables the time and keeps it on the row', async () => {
    await renderModal()
    await screen.findByLabelText('Time: 18:0')
    await toggle('Daily question')
    expect(setDailySetting).toHaveBeenCalledWith({enabled: false, hour: 18, minute: 0})
    expect(mockedTrack).toHaveBeenCalledWith({
      name: 'daily_question_changed',
      props: {enabled: false, hour: 18, minute: 0},
    })
    expect(screen.getByLabelText('Time: 18:0').props.accessibilityState).toEqual({disabled: true})
  })

  it('stores a time picked in the system picker, minutes included', async () => {
    jest.mocked(getDailySetting).mockResolvedValue({enabled: true, hour: 9, minute: 0})
    await renderModal()
    await fireEvent.press(await screen.findByLabelText('Time: 9:0'))
    expect(setDailySetting).toHaveBeenCalledWith({enabled: true, hour: 7, minute: 30})
    expect(screen.getByLabelText('Time: 7:30')).toBeTruthy()
  })

  it('links to the OS setting only while notifications are not allowed', async () => {
    jest.mocked(notificationsAllowed).mockResolvedValue(false)
    await renderModal()
    const allow = await screen.findByLabelText('Allow notifications')
    jest.mocked(notificationsAllowed).mockResolvedValue(true)
    await fireEvent.press(allow)
    expect(openNotificationSetting).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByLabelText('Allow notifications')).toBeNull())
  })

  it('does not nag about OS permission while the daily question is off', async () => {
    jest.mocked(getDailySetting).mockResolvedValue({enabled: false, hour: 18, minute: 0})
    jest.mocked(notificationsAllowed).mockResolvedValue(false)
    await renderModal()
    await waitFor(() =>
      expect(screen.getByLabelText('Daily question').props.accessibilityState).toEqual({
        checked: false,
      })
    )
    expect(screen.queryByLabelText('Allow notifications')).toBeNull()
  })
})

describe('SettingsModal — Send feedback (issue #455)', () => {
  it('opens the contact form set to App feedback with this platform and version', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue()
    await renderModal()
    await fireEvent.press(await screen.findByLabelText('Send feedback'))
    const url = new URL(openURL.mock.calls[0]?.[0] ?? '')
    expect(url.pathname).toBe('/contact')
    expect(url.searchParams.get('about')).toBe('app-feedback')
    expect(url.searchParams.get('platform')).toBe(Platform.OS)
    openURL.mockRestore()
  })
})

const actualI18n = jest.requireActual<{setUiLanguage: (language: string) => void}>('@/lib/i18n')

/** The direction the sheet's root sets for every row. */
const direction = () =>
  screen.root
    ?.queryAll((node) => 'direction' in StyleSheet.flatten(node.props.style ?? {}))
    .map((node) => StyleSheet.flatten(node.props.style).direction)[0]

/** The direction nearest a node, which sets the way its row runs. */
const directionOf = (node: ReturnType<typeof screen.getByLabelText> | null) => {
  for (; node; node = node.parent) {
    const own = StyleSheet.flatten(node.props.style ?? {}).direction
    if (own) return own
  }
  return undefined
}

/** Every icon's glyph, hidden pages' included. */
const icons = () =>
  (
    screen.root?.queryAll(
      (node) => StyleSheet.flatten(node.props.style)?.fontFamily === 'ionicons'
    ) ?? []
  ).map((node) => [node.props.children].flat()[0])

describe('SettingsModal — right to left in a right-to-left UI Language (issue #487)', () => {
  afterEach(async () => {
    await act(() => actualI18n.setUiLanguage('en'))
    jest.mocked(setUiLanguage).mockReset()
  })

  it.each([
    ['English', 'en', 'ltr', 'chevron-forward', 'chevron-back', -1, -5.7],
    ['Hebrew', 'he', 'rtl', 'chevron-back', 'chevron-forward', 1, -8],
  ] as const)(
    'in %s: rows, chevrons, Back and the slide to a deeper page follow the Language',
    async (_name, language, dir, rowChevron, backChevron, slide, switchEnd) => {
      await act(() => actualI18n.setUiLanguage(language))
      await renderModal()
      const gameplay = translate('settings.gameplay')
      await screen.findByLabelText(gameplay)
      expect(direction()).toBe(dir)
      const [label] = screen.getAllByText(translate('settings.language'), {
        includeHiddenElements: true,
      })
      expect(resolvedStyle(label).textAlign).toBe(dir === 'rtl' ? 'left' : undefined)
      // The label's edge is the right one in Hebrew; the trailing control's the left.
      expect(resolvedStyle(screen.getByLabelText(gameplay).parent!)).toMatchObject(
        dir === 'rtl' ? {paddingLeft: 26, paddingRight: 18} : {paddingLeft: 18, paddingRight: 26}
      )
      // The iOS switch's offset, measured on device in each direction.
      expect(
        resolvedStyle(screen.getByLabelText(translate('settings.dailyQuestion')).parent!)
      ).toMatchObject({marginEnd: switchEnd})
      expect(icons()).toContain(glyph(rowChevron))
      expect(icons()).not.toContain(glyph(backChevron))
      await fireEvent.press(screen.getByLabelText(gameplay))
      await layout(gameplay, 300)
      // A deeper page comes in from the right in English and from the left in Hebrew.
      expect(resolvedStyle(pageOf(gameplay)!.parent!)).toMatchObject({
        transform: [{translateX: slide * Dimensions.get('window').width}],
      })
      expect(icons()).toContain(glyph(backChevron))
    }
  )

  it('keeps the swipe chevrons physical in Hebrew: ‹ on the left, › on the right', async () => {
    await act(() => actualI18n.setUiLanguage('he'))
    await renderModal()
    await fireEvent.press(await screen.findByLabelText(translate('settings.gameplay')))
    const left = translate('a11y.swipeLeft')
    const right = translate('a11y.swipeRight')
    const [first] = screen
      .getAllByRole('button')
      .filter((node) => [left, right].includes(node.props.accessibilityLabel))
    expect(first).toBe(screen.getByLabelText(left))
    expect(drawn(left)).toHaveTextContent(glyph('chevron-back'))
    expect(directionOf(first)).toBe('ltr')
  })

  it('mirrors the moment Hebrew is picked, without a restart, and back for English', async () => {
    jest.mocked(setUiLanguage).mockImplementation(actualI18n.setUiLanguage)
    await renderModal()
    await pick('Language', 'עברית')
    expect(direction()).toBe('rtl')
    await pick(translate('settings.language'), 'English')
    expect(direction()).toBe('ltr')
  })
})
