import {useLocalSearchParams} from 'expo-router'
import {useEffect, useState} from 'react'
import {StyleSheet, Text, View} from 'react-native'
import {SafeAreaView} from 'react-native-safe-area-context'
import type {GameId} from '@whocards/decks'
import {getDeck, isPoolBacked} from '@whocards/decks'

import {ScreenBackground} from '@/components/screen-background'
import {UnifiedPlayer} from '@/components/unified-player'
import {env} from '@/env'
import type {Capture} from '@/lib/capture-link'
import {applyCaptureLink} from '@/lib/capture-link'
import {getStoredGame} from '@/lib/game-store'
import {useT} from '@/lib/i18n'
import {viewGame} from '@/lib/play-link'
import {peekPendingTargetGame} from '@/lib/play-transition'

// react-native-css's safe-area adapter re-exports the platform SafeAreaView,
// which does not consume className (see app/index.tsx).
const missingDeckContainerStyle = StyleSheet.create({
  root: {flex: 1, alignItems: 'center', justifyContent: 'center'},
}).root

export default function PlayScreen() {
  const params = useLocalSearchParams<{deck: string; q?: string; lang?: string; view?: string}>()
  const {deck: slug, q, lang, view} = params
  const deck = getDeck(slug)
  const t = useT()

  // A link's `?view=` picks the view; without one it opens in the stored view, like any other way into Play.
  const [initialGame, setInitialGame] = useState<GameId | null>(
    () => viewGame(typeof view === 'string' ? view : undefined) ?? peekPendingTargetGame()
  )

  useEffect(() => {
    if (initialGame !== null) return
    void getStoredGame().then(setInitialGame)
  }, [initialGame])

  // A capture or test build holds the player until the link's state is stored, so the Card never shows the old one.
  const [capture, setCapture] = useState<Capture | null>(() =>
    env.EXPO_PUBLIC_HIDE_STATUS_BAR || env.EXPO_PUBLIC_TEST_BUILD ? null : {bar: false}
  )
  useEffect(() => {
    if (capture || !deck) return
    void applyCaptureLink(deck.slug, deck.languages, params).then((link) =>
      setCapture(env.EXPO_PUBLIC_TEST_BUILD ? {...link, bar: true} : link)
    )
  }, [capture, deck, params])

  if (!deck) {
    return (
      <ScreenBackground>
        <SafeAreaView edges={['top', 'bottom']} style={missingDeckContainerStyle}>
          <Text className="text-darker dark:text-white font-sans">{t('deck.notFound')}</Text>
        </SafeAreaView>
      </ScreenBackground>
    )
  }

  if (initialGame === null || capture === null) {
    return (
      <ScreenBackground>
        <View className="flex-1" />
      </ScreenBackground>
    )
  }

  return (
    <UnifiedPlayer
      deckSlug={deck.slug}
      questionIds={deck.questionIds}
      questions={deck.questions}
      languages={deck.languages}
      poolBacked={isPoolBacked(deck)}
      initialGame={initialGame}
      startId={typeof q === 'string' ? q : undefined}
      startLanguage={typeof lang === 'string' ? lang : undefined}
      capture={capture}
    />
  )
}
