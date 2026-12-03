import {Ionicons} from '@expo/vector-icons'
import type {FontSource} from 'expo-font'
import {useFonts} from 'expo-font'
import {Stack} from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import {StatusBar} from 'expo-status-bar'
import {VariableContextProvider} from 'nativewind'
import {PostHogProvider} from 'posthog-react-native'
import {useEffect} from 'react'
import {Platform} from 'react-native'
import {GestureHandlerRootView} from 'react-native-gesture-handler'
import {useSafeAreaInsets} from 'react-native-safe-area-context'
import {DEFAULT_DECK_SLUG} from '@whocards/decks'
import {identify} from '@whocards/observability'
import {colors, fonts} from '@whocards/tokens'

import {ErrorBoundary} from '@/components/error-boundary'
import {questionFontFamily} from '@/components/question-text'
import {PlayTransitionOverlay} from '@/components/play-transition-overlay'
import {SideSafeArea} from '@/components/side-safe-area'
import {VersionGate} from '@/components/version-gate'
import {HIDE_STATUS_BAR} from '@/lib/iphone-duo'
import {setColorScheme, useColorScheme} from '@/lib/color-scheme'
import {getDeviceId} from '@/lib/device-id'
import {setUiLanguage, useUiLanguage} from '@/lib/i18n'
import {getStoredLanguage} from '@/lib/language-store'
import {askAfterLaunch, listenForPromptTaps, refillDailyQuestions} from '@/lib/notification-store'
import {initObservability, posthog} from '@/lib/observability'
import {getStoredTheme} from '@/lib/theme-store'

// dev → console (core default); release → PostHog. Must run before identify().
initObservability()

// Identify this device so all events share a stable distinct_id.
// getDeviceId() is async on mobile (AsyncStorage backed).
void getDeviceId().then((id) => identify(id))

// Restore a previously-chosen Theme override as early as possible (issue #163,
// a Display setting — CONTEXT.md), before the first paint that could show the
// wrong scheme. `@/lib/color-scheme` already follows the OS Appearance out of
// the box, so this only needs to act when the player has an explicit stored
// override; calling `setColorScheme('system')` for the (common) unset/default
// case is a no-op in effect, just an explicit one.
void getStoredTheme().then((stored) => setColorScheme(stored))
// The app's words follow the stored Language; until one is picked they follow the phone.
void getStoredLanguage(DEFAULT_DECK_SLUG).then((stored) => stored && setUiLanguage(stored))

import '../global.css'

const face = (fontFamily: string, path: FontSource) => ({fontFamily, fontDefinitions: [{path}]})
const GOLOS = require('../../assets/fonts/golos-text.ttf')
// Loaded from the JS bundle, not embedded natively, so an OTA can change a font file. Ionicons too, so icons don't pop in after the text.
const FONT_FAMILIES = [
  ...Object.entries(Ionicons.font).map(([family, path]) => face(family, path)),
  // Android fakes bold for 600 on a lone Regular face; a 500 copy keeps semibold Regular, as when embedded.
  {
    fontFamily: fonts.sans.family,
    fontDefinitions: [
      {path: GOLOS, weight: 400},
      {path: GOLOS, weight: 500},
    ],
  },
  face(fonts.title.family, require('../../assets/fonts/aptly.ttf')),
  face(fonts.hebrew.family, require('../../assets/fonts/noto-sans-hebrew.ttf')),
  face(fonts.chinese.family, require('../../assets/fonts/noto-sans-chinese.ttf')),
  face(fonts.japanese.family, require('../../assets/fonts/noto-sans-japanese.ttf')),
]

// The splash stays up until the brand faces load, so no text draws in the system font. The landing
// screen runs the splash → content handoff (the logo animates from the splash's
// centre into place) and hides the splash itself; this is only a backstop so a deep
// link straight to the player can't get stuck on the splash if the landing never mounts.
void SplashScreen.preventAutoHideAsync()
// Android fades the splash out over 400ms by default, so its logo would ghost over the landing's moving one.
SplashScreen.setOptions({duration: 0})

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES)
  const ready = fontsLoaded || fontError !== null

  useEffect(() => {
    if (!ready) return undefined
    const fallback = setTimeout(() => void SplashScreen.hideAsync(), 1500)
    const cancelAsk = askAfterLaunch()
    return () => {
      clearTimeout(fallback)
      cancelAsk()
    }
  }, [ready])

  useEffect(() => {
    const stopPromptTaps = listenForPromptTaps()
    // Best-effort: a failed schedule must never break launch.
    void refillDailyQuestions().catch(() => {})
    return stopPromptTaps
  }, [])

  // This is the color that shows through the gap during a Stack screen transition.
  // Previously hardcoded to `darkest` because Play/Pick a Card forced dark regardless
  // of the Theme setting (amendment 2) — that justification dissolved once issue #173
  // themed those screens' chrome too, so every screen now themes and this gap color
  // just follows suit, live, via `@/lib/color-scheme`.
  const isDark = useColorScheme() === 'dark'
  const insets = useSafeAreaInsets()
  // golos-text has no Hebrew or CJK glyphs, and iOS's fallback for them is not the Noto face the Questions use.
  const fontSans = questionFontFamily(useUiLanguage())
  // A failed load still renders, in the system font, rather than holding the splash forever.
  if (!ready) return null
  const navigator = (
    <VariableContextProvider value={{'--font-sans': fontSans}}>
      <VersionGate>
        <Stack
          screenOptions={{
            headerShown: false,
            // Padding here, not around the Stack: a screen's background can reach into it, but not past the screen.
            contentStyle: {
              backgroundColor: isDark ? colors.darkest : colors.canvasLight,
              /* oxlint-disable whocards/no-physical-sides -- safe-area insets are physical: the notch side doesn't mirror */
              paddingLeft: insets.left,
              paddingRight: insets.right,
              /* oxlint-enable whocards/no-physical-sides */
            },
            // iOS asks the native-stack screen for its bar style, whose default follows the device, not the Theme.
            statusBarStyle: Platform.OS === 'ios' ? (isDark ? 'light' : 'dark') : undefined,
            statusBarHidden: HIDE_STATUS_BAR,
            animation: 'none',
          }}
        />
      </VersionGate>
    </VariableContextProvider>
  )

  return (
    <GestureHandlerRootView style={{flex: 1}}>
      {/* Fallback default before any screen mounts its own override — every screen
          that actually themes (Library, Play, Pick a Card) sets its own local
          `<StatusBar>` (expo-status-bar: "last mounted wins, revert on unmount"),
          so this only matters for the brief window before one of those mounts. */}
      <StatusBar style="light" hidden={HIDE_STATUS_BAR} />
      {/* ErrorBoundary outermost so it catches render throws from anywhere below,
          including PostHogProvider itself. PostHog autocapture wraps the navigator
          only when a client exists (key configured); the client is disabled in dev.

          captureScreens is OFF: PostHogProvider mounts ABOVE expo-router's navigation
          container, so its screen-tracking hook can't find a navigation object and
          throws "Couldn't find a navigation object" — non-fatal on iOS but a white
          screen on Android release. Screen/view events are already captured explicitly
          via `track()` in the player (deck_opened, question_shown, dwell), so touch
          autocapture is all we take from the provider. */}
      <SideSafeArea>
        <ErrorBoundary>
          {posthog ? (
            <PostHogProvider
              client={posthog}
              autocapture={{captureTouches: true, captureScreens: false}}
            >
              {navigator}
            </PostHogProvider>
          ) : (
            navigator
          )}
          <PlayTransitionOverlay />
        </ErrorBoundary>
      </SideSafeArea>
    </GestureHandlerRootView>
  )
}
