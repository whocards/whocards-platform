import {Ionicons} from '@expo/vector-icons'
import {BottomSheet, Host, RNHostView, Switch} from '@expo/ui'
import {DateTimePicker} from '@expo/ui/community/datetime-picker'
import {getCalendars} from 'expo-localization'
import type {ReactNode} from 'react'
import {createContext, useContext, useEffect, useRef, useState} from 'react'
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import type {GameId} from '@whocards/decks'
import {DEFAULT_GAME, getDirection, getLanguageName} from '@whocards/decks'
import {EVENTS, track} from '@whocards/observability/events'
import type {SharedValue} from 'react-native-reanimated'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {colors} from '@whocards/tokens'

import {DailyTimeWheel} from '@/components/daily-time-wheel'
import {questionFontFamily} from '@/components/question-text'
import {SegmentedControl} from '@/components/segmented-control'
import {useIsDark} from '@/lib/color-scheme'
import {buildFeedbackUrl} from '@/lib/feedback-url'
import {getStoredGame, setStoredGame} from '@/lib/game-store'
import {selection} from '@/lib/haptics'
import {deviceLanguage} from '@/lib/device-language'
import {
  getStoredLanguage,
  getStoredSecondaryLanguages,
  setStoredLanguage,
  setStoredSecondaryLanguages,
} from '@/lib/language-store'
import type {DailySetting} from '@/lib/notification-store'
import {
  DAILY_HOUR,
  getDailySetting,
  notificationsAllowed,
  openNotificationSetting,
  refillDailyQuestions,
  setDailySetting,
} from '@/lib/notification-store'
import {getStoredCardAnimation, setStoredCardAnimation} from '@/lib/card-animation-store'
import type {CardAnimation} from '@/lib/card-animation-store'
import {nextSwipe} from '@/lib/swipe-direction'
import type {SwipeDirection} from '@/lib/swipe-direction'
import {getStoredSwipeDirection, setStoredSwipeDirection} from '@/lib/swipe-direction-store'
import {NATIVE_LANGUAGE_NAMES, setUiLanguage, useT, useUiLanguage} from '@/lib/i18n'
import type {MessageKey} from '@/lib/i18n'
import {MOTION_DURATION, motionDuration} from '@/lib/motion'
import {SHEET_DIVIDER, SHEET_PADDING, sheetTheme} from '@/lib/sheet-theme'
import {getStoredTabletopMode, setStoredTabletopMode} from '@/lib/tabletop-store'
import type {ThemeSetting} from '@/lib/theme-store'
import {useStageDimensions} from '@/components/side-safe-area'
import {useSafeAreaInsets} from 'react-native-safe-area-context'

const THEME_OPTIONS = [
  {value: 'system', key: 'settings.themeSystem'},
  {value: 'light', key: 'settings.themeLight'},
  {value: 'dark', key: 'settings.themeDark'},
] as const satisfies readonly {value: ThemeSetting; key: MessageKey}[]

// Card first: it is the default View.
const VIEW_OPTIONS = [
  {value: 'pick', key: 'settings.viewCard'},
  {value: 'wh', key: 'settings.viewFullScreen'},
] as const satisfies readonly {value: GameId; key: MessageKey}[]

const CARD_ANIMATION_OPTIONS = [
  {value: 'slide', key: 'settings.slide'},
  {value: 'flip', key: 'settings.flip'},
] as const satisfies readonly {value: CardAnimation; key: MessageKey}[]

// Left first and pinned left to right (PHYSICAL) in every Language, so each chevron sits on the side its finger moves to.
const SWIPE_OPTIONS = [
  {value: 'left', icon: 'chevron-back', a11yKey: 'a11y.swipeLeft'},
  {value: 'right', icon: 'chevron-forward', a11yKey: 'a11y.swipeRight'},
] as const satisfies readonly {value: SwipeDirection; icon: string; a11yKey: MessageKey}[]
const PHYSICAL = {direction: 'ltr'} as const

// Caps the rows at this fraction of the window; they only scroll under max Dynamic Type or in landscape.
const SHEET_MAX_HEIGHT_RATIO = 0.8
// Material's drag handle (4dp bar, 22dp above and below) and the rows' bottom padding (pb-4), outside the ScrollView.
const ANDROID_SHEET_CHROME = 48 + 16

// After a close iOS doesn't report (the screen reader's), stage changes wait out the sheet's native teardown (~100ms block ending ~690ms in).
export const SHEET_CLOSE_MS = 720

const languageName = (code: string) => NATIVE_LANGUAGE_NAMES[code] ?? getLanguageName(code) ?? code

// The phone's 12/24-hour setting; Android's time dialog and the time pill both follow it.
const uses24Hour = () => getCalendars()[0]?.uses24hourClock ?? true

export const formatTime = ({hour, minute}: Pick<DailySetting, 'hour' | 'minute'>) =>
  uses24Hour()
    ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
    : `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`

type SettingsModalProps = {
  visible: boolean
  /** `sheetGone` when iOS reports the sheet fully dismissed; the screen reader's close gets no report. */
  onClose: (sheetGone?: boolean) => void
  /** Android: the sheet has finished hiding, so stage changes waiting on it can start. */
  onGone?: () => void
  /** The deck whose languages the Language rows edit: they are stored per deck. */
  deckSlug: string
  languages: string[]
  theme: ThemeSetting
  onSelectTheme: (theme: ThemeSetting) => void
  /** The Game on screen, when it can differ from the stored one (a deep link always opens Full screen). */
  currentGame?: GameId
  /** Every Game pick; the play screens switch player once the sheet closes. */
  onSelectGame?: (game: GameId) => void
  /** The language on screen, when it can differ from the stored one (a shared link's). */
  currentLanguage?: string
  /** Every Language pick, even one equal to the stored value; the play screen applies it live. */
  onSelectLanguage?: (language: string) => void
  /** Window x of the edges the rows line up with (the Card's, in Card view); the sheet's own otherwise. */
  alignTo?: {left: number; right: number}
  /** The page the sheet opens on, over Settings; Back still reaches Settings. */
  startPage?: Screen
}

/** Where the rows' visible left and right edges sit, in points from the window's edges. */
type Inset = {left: number; right: number}
type Screen = 'settings' | 'gameplay' | 'language' | 'secondLanguage'
const TITLE = {
  settings: 'settings.title',
  gameplay: 'settings.gameplay',
  language: 'settings.language',
  secondLanguage: 'settings.secondLanguage',
} as const satisfies Record<Screen, MessageKey>

// Here, not in sheet-theme: its iOS file never had it, so iOS drew no circle behind the X.
const PILL = 'bg-gray-lighter dark:bg-white/10 rounded-full'

const DEFAULT_INSET: Inset = {left: 26, right: 26}
const RowInset = createContext<Inset>(DEFAULT_INSET)

type Trailing = 'switch' | 'segmented' | 'chevron' | 'none'
// Where each piece is drawn relative to its layout edge inside the iOS 26 sheet (measured on device).
// A mirrored SwiftUI switch is drawn 2.3pt further in than an LTR one, hence its own switchRtl.
const DRAWN_AT: Record<Trailing | 'label' | 'switchRtl', number> =
  Platform.OS === 'ios'
    ? {label: 8, switch: -5.7, switchRtl: -8, segmented: -7.7, chevron: -14, none: 0}
    : {label: 0, switch: 0, switchRtl: 0, segmented: 0, chevron: 0, none: 0}

// The app isn't forced RTL (I18nManager), so a right-to-left UI Language mirrors the sheet itself.
const useRtl = () => getDirection(useUiLanguage()) === 'rtl'

// Under an RTL direction React Native reads 'left' as the start edge, so Latin names in a Hebrew sheet sit right too.
const START_ALIGN = {textAlign: 'left'} as const

/** Puts a row's label and trailing control on the shared edges (the Card's, in Card view); the label's edge is the right one in a right-to-left Language. */
const useEdges = (trailing: Trailing) => {
  const inset = useContext(RowInset)
  const rtl = useRtl()
  return {
    rtl,
    /* oxlint-disable whocards/no-physical-sides -- the Card's edges are physical; `rtl` already picks the label's side */
    row: rtl
      ? {paddingLeft: inset.left, paddingRight: inset.right - DRAWN_AT.label}
      : {paddingLeft: inset.left - DRAWN_AT.label, paddingRight: inset.right},
    /* oxlint-enable whocards/no-physical-sides */
    trailing: {marginEnd: DRAWN_AT[rtl && trailing === 'switch' ? 'switchRtl' : trailing]},
    text: rtl ? START_ALIGN : undefined,
  }
}

type RowProps = {
  label: string
  hint?: string
  /** Shown before the chevron of a row that opens a page, and read as the row's value. */
  value?: string
  /** The languages the label and value are written in, so each gets its script's face, whatever the app's Language. */
  labelLanguage?: string
  valueLanguage?: string
  /** A row in a page's list of options. */
  selected?: boolean
  last?: boolean
  trailing?: Trailing
  /** Makes the whole row a button (a row that opens another page, or an option). */
  onPress?: () => void
  children?: ReactNode
}

const MEASURE = {position: 'absolute', opacity: 0} as const

// A row button lies behind the row's content, so a control on the row (the second language's X) stays its own button.
const BEHIND_BUTTON = {
  pointerEvents: 'none',
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const

/** One setting: its label on the left, its control inline on the right. Every row shares one min height. */
const Row = ({
  label,
  hint,
  value,
  labelLanguage,
  valueLanguage,
  selected,
  last = false,
  trailing = 'none',
  onPress,
  children,
}: RowProps) => {
  const edges = useEdges(trailing)
  const isDark = useIsDark()
  const behind = onPress ? BEHIND_BUTTON : {}
  const segmented = trailing === 'segmented'
  // The label's widest word, so a long one (Kartenanimation) squeezes the control's text, not breaks mid-word.
  const [wordWidth, setWordWidth] = useState(0)
  const labelFont = labelLanguage && {fontFamily: questionFontFamily(labelLanguage)}
  return (
    <View
      className={`${SHEET_DIVIDER} min-h-14 flex-row items-center justify-between gap-3 py-2 ${
        last ? '' : 'border-b'
      }`}
      style={edges.row}
    >
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={value === undefined ? undefined : {text: value}}
          accessibilityState={selected === undefined ? undefined : {selected}}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {segmented ? (
        <Text
          className="font-sans text-lg"
          style={[MEASURE, labelFont]}
          onLayout={(event) => setWordWidth(Math.ceil(event.nativeEvent.layout.width))}
          {...BEHIND_BUTTON}
        >
          {label.split(' ').join('\n')}
        </Text>
      ) : null}
      <View className="flex-1" style={{minWidth: wordWidth}} {...behind}>
        <Text
          className="text-darker dark:text-white font-sans text-lg"
          style={[edges.text, labelFont]}
        >
          {label}
        </Text>
        {hint ? (
          <Text
            className="text-mutedOnLight dark:text-gray-dark font-sans text-sm"
            style={edges.text}
          >
            {hint}
          </Text>
        ) : null}
      </View>
      <View
        className={`flex-row items-center gap-3 ${segmented ? 'shrink' : ''}`}
        style={edges.trailing}
        pointerEvents="box-none"
      >
        {children}
        {value === undefined && !selected ? null : (
          <View className="flex-row items-center gap-3" {...behind}>
            {value === undefined ? null : (
              <Text
                className="text-darker dark:text-white font-sans text-lg"
                style={valueLanguage ? {fontFamily: questionFontFamily(valueLanguage)} : undefined}
              >
                {value}
              </Text>
            )}
            {value !== undefined && onPress ? (
              <Ionicons
                name={edges.rtl ? 'chevron-back' : 'chevron-forward'}
                size={20}
                color={isDark ? colors.gray.dark : colors.mutedOnLight}
              />
            ) : null}
            {selected ? <Ionicons name="checkmark" size={20} color={accent(isDark)} /> : null}
          </View>
        )}
      </View>
    </View>
  )
}

type PageProps = {
  active: boolean
  width: number
  onHeight: (height: number) => void
  children: ReactNode
}

/** One page of the sheet; the hidden one is out of reach for screen readers and touch. */
const Page = ({active, width, onHeight, children}: PageProps) => (
  <View
    style={{width}}
    onLayout={(event) => onHeight(event.nativeEvent.layout.height)}
    pointerEvents={active ? 'auto' : 'none'}
    accessibilityElementsHidden={!active}
    importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
  >
    {children}
  </View>
)

type HeaderLayerProps = {
  index: number
  active: boolean
  pageX: SharedValue<number>
  children: ReactNode
}

/** One page's header, stacked over Settings' own: it fades out as its page slides away and in as it arrives. */
const HeaderLayer = ({index, active, pageX, children}: HeaderLayerProps) => {
  const fade = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - Math.abs(pageX.get() - index) * 2),
  }))
  return (
    <Animated.View
      style={[index > 0 && StyleSheet.absoluteFill, fade]}
      pointerEvents={active ? 'auto' : 'none'}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  )
}

type HeaderProps = {
  title: string
  /** Names the page Back returns to. */
  back?: {label: string; run: () => void}
  onClose: () => void
  isDark: boolean
}

// No visible X: the handle, a swipe or Back closes the sheet, and screen readers get a close action.
const Header = ({title, back, onClose, isDark}: HeaderProps) => {
  const edges = useEdges('none')
  const t = useT()
  const close = {
    accessibilityActions: [{name: 'close', label: t('a11y.close')}],
    onAccessibilityAction: ({nativeEvent}: {nativeEvent: {actionName: string}}) => {
      if (nativeEvent.actionName === 'close') onClose()
    },
  }
  return (
    <View className={`flex-row items-center pb-2 ${SHEET_PADDING.top}`} style={edges.row}>
      {back ? (
        <Pressable
          onPress={back.run}
          accessibilityRole="button"
          accessibilityLabel={back.label}
          {...close}
          hitSlop={12}
          className="flex-row items-center gap-1"
          style={{marginStart: -6}}
        >
          <Ionicons
            name={edges.rtl ? 'chevron-forward' : 'chevron-back'}
            size={24}
            color={isDark ? colors.white : colors.darker}
          />
          <Text className="text-darker dark:text-white font-title text-2xl">{title}</Text>
        </Pressable>
      ) : (
        <Text
          accessibilityRole="header"
          {...close}
          className="text-darker dark:text-white font-title text-2xl"
        >
          {title}
        </Text>
      )}
    </View>
  )
}

type NativeProps = {isDark: boolean}

type ToggleProps = NativeProps & {label: string; value: boolean; onChange: (value: boolean) => void}

// The native switch carries no label of its own, so the wrapper is the screen reader's switch.
const Toggle = ({label, value, onChange, isDark}: ToggleProps) => {
  const rtl = useRtl()
  return (
    <View
      accessible
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{checked: value}}
      accessibilityActions={[{name: 'activate'}]}
      onAccessibilityAction={() => onChange(!value)}
    >
      <Host
        matchContents
        colorScheme={isDark ? 'dark' : 'light'}
        seedColor={accent(isDark)}
        layoutDirection={rtl ? 'rightToLeft' : undefined}
      >
        <Switch value={value} onValueChange={onChange} />
      </Host>
    </View>
  )
}

/** Shown under the Daily question while the system hasn't granted notifications. */
const AllowNotificationsRow = ({
  onPress,
  mutedColor,
}: {
  onPress: () => void
  mutedColor: string
}) => {
  const edges = useEdges('none')
  const t = useT()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('settings.allowNotifications')}
      className="min-h-14 flex-row items-center justify-between gap-3 py-2"
      style={edges.row}
    >
      <View className="flex-1">
        <Text className="text-darker dark:text-white font-sans text-lg" style={edges.text}>
          {t('settings.allowNotifications')}
        </Text>
        <Text
          className="text-mutedOnLight dark:text-gray-dark font-sans text-sm"
          style={edges.text}
        >
          {t('settings.notificationsOff')}
        </Text>
      </View>
      <Ionicons name="open-outline" size={16} color={mutedColor} />
    </Pressable>
  )
}

// Android's BottomSheet unmounts its content once its hide animation ends.
const OnUnmount = ({run}: {run?: () => void}) => {
  const runRef = useRef(run)
  useEffect(() => {
    runRef.current = run
  }, [run])
  useEffect(() => () => runRef.current?.(), [])
  return null
}

const accent = (isDark: boolean) => (isDark ? colors.accentOnDark : colors.accentOnLight)

/**
 * The one settings menu, behind the home screen's Settings button and the play bar's gear: the
 * platform's own bottom sheet (Liquid Glass on iOS, Material on Android). The View and Card animation
 * are segmented; each language opens a page listing them, never a popup menu, which iOS clips to the
 * room above the sheet and which leaves the time picker stuck when a tap on it closes the menu;
 * Tabletop mode and Daily question are native switches; the Daily question time is the system time picker.
 */
export const SettingsModal = ({
  visible,
  onClose,
  onGone,
  deckSlug,
  languages,
  theme,
  onSelectTheme,
  currentGame,
  onSelectGame,
  currentLanguage,
  onSelectLanguage,
  alignTo,
  startPage,
}: SettingsModalProps) => {
  const isDark = useIsDark()
  const reduceMotion = useReducedMotion()
  const t = useT()
  const rtl = useRtl()
  const uiLanguage = useUiLanguage()
  const mutedColor = isDark ? colors.gray.dark : colors.mutedOnLight
  const {height: windowHeight, width: windowWidth} = useStageDimensions()
  const insets = useSafeAreaInsets()
  // The Header's height, where the ScrollView starts.
  const [headerHeight, setHeaderHeight] = useState(0)
  // Android's sheet stops below the status bar and above the taskbar; content taller than that takes no touches once the sheet is fully open.
  const rowsMaxHeight =
    Platform.OS === 'android'
      ? Math.min(
          windowHeight * SHEET_MAX_HEIGHT_RATIO,
          windowHeight - insets.top - insets.bottom - ANDROID_SHEET_CHROME - headerHeight
        )
      : windowHeight * SHEET_MAX_HEIGHT_RATIO
  // Pages pushed over Settings the way iOS Settings does; the one Back left stays rendered to slide out.
  // The start page opens already slid in, over Settings, with no slide.
  const startDepth = startPage ? 1 : 0
  const startStack: Screen[] = startPage ? ['settings', startPage] : ['settings']
  const [stack, setStack] = useState(startStack)
  const [depth, setDepth] = useState(startDepth)
  // A page takes touches only once it has slid in, or a quick second tap on Gameplay flips the switch sliding in under it.
  const [settledDepth, setSettledDepth] = useState<number | null>(startDepth)
  const [pageWidth, setPageWidth] = useState(windowWidth)
  const pageX = useSharedValue(startDepth)
  const slideTo = (next: number) => {
    setDepth(next)
    setSettledDepth(null)
    pageX.set(
      withTiming(
        next,
        {duration: motionDuration(MOTION_DURATION.slide, reduceMotion)},
        (finished) => {
          if (finished) runOnJS(settle)(next)
        }
      )
    )
  }
  // A page Back left goes once it is out of sight.
  const settle = (next: number) => {
    setSettledDepth(next)
    setStack((pages) => pages.slice(0, next + 1))
    setPageHeights((heights) => heights.slice(0, next + 1))
  }
  // Each page's own height, by depth: the sheet's height follows the slide from one to the next.
  const [pageHeights, setPageHeights] = useState<number[]>([])
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const push = (screen: Screen) => {
    selection()
    scrollRef.current?.scrollTo({y: 0, animated: false})
    setStack([...stack.slice(0, depth + 1), screen])
    slideTo(depth + 1)
  }
  useEffect(() => {
    if (!visible) return
    setStack(startPage ? ['settings', startPage] : ['settings'])
    setDepth(startDepth)
    setSettledDepth(startDepth)
    pageX.set(startDepth)
  }, [visible, pageX, startPage, startDepth])
  const pagerStyle = useAnimatedStyle(() => {
    const x = pageX.get()
    const from = pageHeights[Math.floor(x)]
    const to = pageHeights[Math.ceil(x)] ?? from
    return {
      // Deeper pages lie to the left in a right-to-left Language, so they come in from the left.
      transform: [{translateX: (rtl ? x : -x) * pageWidth}],
      height: from === undefined ? undefined : from + ((to ?? from) - from) * (x % 1),
    }
  })
  const cardInset = alignTo && {left: alignTo.left, right: windowWidth - alignTo.right}
  // Only a Card spanning the sheet sets the edges: a floating sheet (unfolded iPhone Duo) or a narrow Card (folded) would squash the rows.
  const inset: Inset =
    cardInset &&
    pageWidth > windowWidth * 0.75 &&
    Math.max(cardInset.left, cardInset.right) <= DEFAULT_INSET.left * 2
      ? cardInset
      : DEFAULT_INSET

  const [game, setGame] = useState<GameId>(DEFAULT_GAME)
  const [language, setLanguage] = useState(() => deviceLanguage(languages))
  const [secondary, setSecondary] = useState<string[]>([])
  const [tabletop, setTabletop] = useState(false)
  const [cardAnimation, setCardAnimation] = useState<CardAnimation>('slide')
  const [swipeDirection, setSwipeDirection] = useState<SwipeDirection>()
  const [daily, setDaily] = useState<DailySetting>({enabled: true, hour: DAILY_HOUR, minute: 0})
  const [allowed, setAllowed] = useState(true)
  // Android's time picker is a dialog, opened from the time pill.
  const [timeOpen, setTimeOpen] = useState(false)
  const mounted = useRef(false)

  // Reload on every open: another screen's sheet may have changed them since.
  useEffect(() => {
    if (mounted.current && !visible) return
    mounted.current = true
    if (currentGame) setGame(currentGame)
    else void getStoredGame().then(setGame)
    void getStoredTabletopMode().then(setTabletop)
    void getStoredCardAnimation().then(setCardAnimation)
    void getStoredSwipeDirection().then(setSwipeDirection)
    void getDailySetting().then(setDaily)
    void notificationsAllowed().then(setAllowed, () => {})
    if (!currentLanguage) {
      void getStoredLanguage(deckSlug).then((stored) => {
        if (stored && languages.includes(stored)) setLanguage(stored)
      })
    }
    void getStoredSecondaryLanguages(deckSlug).then((stored) =>
      setSecondary(stored.filter((code) => languages.includes(code)))
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckSlug, visible])

  // The play screen applies a pick live, and a warm link can switch the Language while the sheet is open.
  useEffect(() => {
    if (currentLanguage) setLanguage(currentLanguage)
  }, [currentLanguage])

  // A warm link can switch the Game while the sheet is open.
  useEffect(() => {
    if (currentGame) setGame(currentGame)
  }, [currentGame])

  // Coming back from the OS setting with the sheet still open: show the new permission and schedule.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !visible) return
      void notificationsAllowed().then(setAllowed, () => {})
      void refillDailyQuestions().catch(() => {})
    })
    return () => sub.remove()
  }, [visible])

  const changeDaily = (next: DailySetting) => {
    track({
      name: EVENTS.DAILY_QUESTION_CHANGED,
      props: {enabled: next.enabled, hour: next.hour, minute: next.minute},
    })
    setDaily(next)
    void setDailySetting(next).catch(() => {})
  }

  const changeTime = (date: Date) =>
    changeDaily({...daily, hour: date.getHours(), minute: date.getMinutes()})

  const allowNotifications = async () => {
    await openNotificationSetting()
    setAllowed(await notificationsAllowed())
  }

  const setSecondaryLanguages = (next: string[]) => {
    selection()
    track({name: EVENTS.SECONDARY_LANGUAGES_CHANGED, props: {deck_id: deckSlug, secondary: next}})
    setSecondary(next)
    void setStoredSecondaryLanguages(deckSlug, next)
  }

  const selectLanguage = (next: string) => {
    selection()
    if (next !== language) {
      track({name: EVENTS.LANGUAGE_CHANGED, props: {deck_id: deckSlug, from: language, to: next}})
    }
    setLanguage(next)
    setUiLanguage(next)
    // The daily Question already queued follows the new Language too.
    void setStoredLanguage(deckSlug, next)
      .then(() => refillDailyQuestions())
      .catch(() => {})
    onSelectLanguage?.(next)
    if (secondary.includes(next)) setSecondaryLanguages([])
  }

  const languageOptions = languages.map((code) => ({value: code, label: languageName(code)}))
  const hasLanguageChoice = languages.length > 1
  const secondaryOptions = languageOptions.filter((option) => option.value !== language)
  // A link can open a Card in the saved second language; it then shows as off, still saved.
  const activeSecondary = secondary.find((code) => code !== language)
  // With one on, the list holds only languages: the X beside the row is the way off.
  const secondLanguageOptions = activeSecondary
    ? secondaryOptions
    : [{value: '', label: t('settings.none')}, ...secondaryOptions]
  const removeSecondary = () => setSecondaryLanguages([])
  const time = new Date(2000, 0, 1, daily.hour, daily.minute)

  const pages: Record<Screen, ReactNode> = {
    settings: (
      <>
        <Row
          label={t('settings.language')}
          value={languageName(language)}
          trailing={hasLanguageChoice ? 'chevron' : 'none'}
          onPress={hasLanguageChoice ? () => push('language') : undefined}
        />
        <Row
          label={t('settings.gameplay')}
          hint={t('settings.gameplayHint')}
          value={t(game === 'pick' ? 'settings.viewCard' : 'settings.viewFullScreen')}
          trailing="chevron"
          onPress={() => push('gameplay')}
        />
        <Row label={t('settings.theme')} trailing="segmented">
          <SegmentedControl
            label={t('settings.theme')}
            options={THEME_OPTIONS.map(({value, key}) => ({value, label: t(key)}))}
            current={theme}
            onSelect={(next) => {
              selection()
              onSelectTheme(next)
            }}
          />
        </Row>
        <Row label={t('settings.dailyQuestion')} last={!daily.enabled || allowed} trailing="switch">
          {/* Off disables the time, never removes it: the row must not jump. */}
          {Platform.OS === 'android' ? (
            <Pressable
              onPress={() => setTimeOpen(true)}
              disabled={!daily.enabled}
              accessibilityRole="button"
              accessibilityLabel={t('settings.time', {time: formatTime(daily)})}
              accessibilityState={{disabled: !daily.enabled}}
              className={`${PILL} px-3 py-1.5 ${daily.enabled ? '' : 'opacity-40'}`}
            >
              <Text className="text-darker dark:text-white font-sans text-base font-semibold">
                {formatTime(daily)}
              </Text>
            </Pressable>
          ) : (
            <DateTimePicker
              value={time}
              mode="time"
              display="compact"
              disabled={!daily.enabled}
              themeVariant={isDark ? 'dark' : 'light'}
              accentColor={accent(isDark)}
              onValueChange={(_, date) => changeTime(date)}
            />
          )}
          <Toggle
            label={t('settings.dailyQuestion')}
            value={daily.enabled}
            onChange={(enabled) => {
              selection()
              changeDaily({...daily, enabled})
            }}
            isDark={isDark}
          />
        </Row>
        {Platform.OS === 'android' && timeOpen ? (
          <DailyTimeWheel
            hour={daily.hour}
            minute={daily.minute}
            uses24Hour={uses24Hour()}
            isDark={isDark}
            onChange={({hour, minute}) => changeDaily({...daily, hour, minute})}
            onClose={() => setTimeOpen(false)}
          />
        ) : null}
        {daily.enabled && !allowed ? (
          <AllowNotificationsRow
            onPress={() => void allowNotifications().catch(() => {})}
            mutedColor={mutedColor}
          />
        ) : null}
        <View className={`${SHEET_DIVIDER} min-h-14 items-center justify-center border-t`}>
          <Pressable
            onPress={() => void Linking.openURL(buildFeedbackUrl()).catch(() => {})}
            accessibilityRole="link"
            accessibilityLabel={t('settings.sendFeedback')}
            hitSlop={12}
            className="flex-row items-center gap-1.5"
          >
            <Text className="text-mutedOnLight dark:text-gray-dark font-sans text-base font-semibold">
              {t('settings.sendFeedback')}
            </Text>
            <Ionicons name="open-outline" size={15} color={mutedColor} />
          </Pressable>
        </View>
      </>
    ),
    gameplay: (
      <>
        <Row label={t('settings.view')} trailing="segmented">
          <SegmentedControl
            label={t('settings.view')}
            equal
            options={VIEW_OPTIONS.map(({value, key}) => ({value, label: t(key)}))}
            current={game}
            onSelect={(next) => {
              selection()
              if (next === game) return
              track({name: EVENTS.GAME_CHANGED, props: {from: game, to: next}})
              setGame(next)
              void setStoredGame(next)
              onSelectGame?.(next)
            }}
          />
        </Row>
        {hasLanguageChoice ? (
          <Row
            label={t('settings.secondLanguage')}
            value={activeSecondary ? languageName(activeSecondary) : t('settings.none')}
            valueLanguage={activeSecondary}
            trailing="chevron"
            onPress={() => push('secondLanguage')}
          >
            {activeSecondary ? (
              <Pressable
                onPress={removeSecondary}
                accessibilityRole="button"
                accessibilityLabel={t('settings.removeSecondLanguage')}
                hitSlop={8}
                className={`${PILL} h-8 w-8 items-center justify-center`}
              >
                <Ionicons name="close" size={16} color={isDark ? colors.white : colors.darker} />
              </Pressable>
            ) : null}
          </Row>
        ) : null}
        <Row label={t('settings.tabletop')} hint={t('settings.tabletopHint')} trailing="switch">
          <Toggle
            label={t('settings.tabletop')}
            value={tabletop}
            onChange={(next) => {
              selection()
              // Global setting with no deck context, so no deck_id (same shape as THEME_CHANGED).
              track({name: EVENTS.TABLETOP_MODE_CHANGED, props: {enabled: next}})
              setTabletop(next)
              void setStoredTabletopMode(next)
            }}
            isDark={isDark}
          />
        </Row>
        <Row label={t('settings.cardAnimation')} trailing="segmented">
          <SegmentedControl
            label={t('settings.cardAnimation')}
            equal
            options={CARD_ANIMATION_OPTIONS.map(({value, key}) => ({
              value,
              label: t(key),
            }))}
            current={cardAnimation}
            onSelect={(next) => {
              selection()
              track({name: EVENTS.CARD_ANIMATION_CHANGED, props: {animation: next}})
              setCardAnimation(next)
              void setStoredCardAnimation(next)
            }}
          />
        </Row>
        <Row label={t('settings.swipe')} trailing="segmented" last>
          <View className="shrink" style={PHYSICAL}>
            <SegmentedControl
              label={t('settings.swipe')}
              options={SWIPE_OPTIONS.map(({value, icon, a11yKey}) => ({
                value,
                icon,
                accessibilityLabel: t(a11yKey),
              }))}
              current={nextSwipe(swipeDirection, uiLanguage)}
              onSelect={(next) => {
                selection()
                setSwipeDirection(next)
                void setStoredSwipeDirection(next)
              }}
            />
          </View>
        </Row>
      </>
    ),
    language: languageOptions.map((option, index) => (
      <Row
        key={option.value}
        label={option.label}
        labelLanguage={option.value}
        selected={option.value === language}
        trailing="chevron"
        last={index === languageOptions.length - 1}
        onPress={() => {
          selectLanguage(option.value)
          slideTo(depth - 1)
        }}
      />
    )),
    secondLanguage: secondLanguageOptions.map((option, index) => (
      <Row
        key={option.value}
        label={option.label}
        labelLanguage={option.value || undefined}
        selected={option.value === (activeSecondary ?? '')}
        trailing="chevron"
        last={index === secondLanguageOptions.length - 1}
        onPress={() => {
          setSecondaryLanguages(option.value ? [option.value] : [])
          slideTo(depth - 1)
        }}
      />
    )),
  }

  return (
    <BottomSheet
      isPresented={visible}
      // iOS reports this once the sheet is gone; Android reports that through onGone.
      onDismiss={() => onClose(Platform.OS === 'ios')}
      contentPadding={0}
      {...sheetTheme(isDark)}
    >
      {/* The sheet is SwiftUI / Compose: its React Native rows take its width and report their height. */}
      <RNHostView matchContents={{vertical: true}}>
        <View
          onAccessibilityEscape={() => onClose()}
          className={`overflow-hidden ${SHEET_PADDING.bottom}`}
          style={{direction: rtl ? 'rtl' : 'ltr'}}
          onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
        >
          {Platform.OS === 'android' ? <OnUnmount run={onGone} /> : null}
          <RowInset.Provider value={inset}>
            <View>
              {stack.map((screen, index) => (
                <HeaderLayer key={screen} index={index} active={index === depth} pageX={pageX}>
                  <Header
                    title={t(TITLE[screen])}
                    back={
                      index > 0
                        ? {
                            label: t(
                              stack[index - 1] === 'gameplay'
                                ? 'settings.backToGameplay'
                                : 'settings.backToSettings'
                            ),
                            run: () => {
                              selection()
                              slideTo(index - 1)
                            },
                          }
                        : undefined
                    }
                    onClose={() => onClose()}
                    isDark={isDark}
                  />
                </HeaderLayer>
              ))}
            </View>
            <ScrollView
              ref={scrollRef}
              style={{maxHeight: rowsMaxHeight}}
              onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.y)}
              // Hands a drag the rows can't take to the sheet, which opens fully before they scroll.
              nestedScrollEnabled
              bounces={false}
            >
              <Animated.View
                className="flex-row items-start overflow-hidden"
                style={[{width: pageWidth * stack.length}, pagerStyle]}
              >
                {stack.map((screen, index) => (
                  <Page
                    key={screen}
                    active={settledDepth === index}
                    width={pageWidth}
                    onHeight={(height) =>
                      setPageHeights((heights) => {
                        const next = [...heights]
                        next[index] = height
                        return next
                      })
                    }
                  >
                    {pages[screen]}
                  </Page>
                ))}
              </Animated.View>
            </ScrollView>
          </RowInset.Provider>
        </View>
      </RNHostView>
    </BottomSheet>
  )
}
