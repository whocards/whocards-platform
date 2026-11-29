import type {ReactNode} from 'react'
import {Image, StyleSheet, View} from 'react-native'
import type {SharedValue} from 'react-native-reanimated'
import Animated, {useAnimatedStyle} from 'react-native-reanimated'
import {colors} from '@whocards/tokens'

import {useSideBleed} from '@/components/side-safe-area'
import {useIsDark} from '@/lib/color-scheme'
// Rasterized from the website's public/background.svg (the bg-hero texture).
// Dark is the original (dark-only) asset; light is a recolored variant for the
// Theme Display setting (issue #163) — see docs/design/163-light-mode/proposal.md.
const textureDark = require('../../assets/images/background.png')
const textureLight = require('../../assets/images/background-light.png')
// Mid-tone table variant (owner, live session): the Pick a Card table in dark
// theme — lighter than the dark canvas, darker than the light one.
const textureMid = require('../../assets/images/background-mid.png')

type ScreenBackgroundProps = {
  children: ReactNode
  /** optional 0–1 opacity for the texture (e.g. to fade it in on first launch) */
  textureOpacity?: SharedValue<number>
  /**
   * Table variant (owner, live session 2026-07-03): the Pick a Card table —
   * light canvas in light theme, mid-tone in dark theme (full light was too
   * jarring against dark chrome).
   */
  table?: boolean
  /** Fires once the texture is on screen: it lands a frame or two after mount. */
  onDisplay?: () => void
}

/**
 * Full-screen WhoCards backdrop: the brand hero texture over a solid base. Uses
 * expo-image (memory-efficient decode + cache) absolutely filled behind the
 * content, since expo-image has no `ImageBackground` equivalent. The base colour
 * is always painted, so a `textureOpacity` fade reveals the texture over the
 * solid base. Follows the Theme Display setting (issue #163) — every caller
 * themes now, including Play and Pick a Card (issue #173): the Card is the
 * brand object and stays dark in both themes, but the chrome/canvas around it
 * follows the theme like every other screen. Callers that need a Card to stay
 * dark regardless of theme paint their own small dark panel behind it instead
 * of forcing this whole canvas dark (see `app/play/[deck].tsx`).
 */
export const ScreenBackground = ({
  children,
  textureOpacity,
  table,
  onDisplay,
}: ScreenBackgroundProps) => {
  const isDark = useIsDark()
  const midTable = table && isDark
  const bleed = useSideBleed()

  const textureStyle = useAnimatedStyle(() => ({
    opacity: textureOpacity ? textureOpacity.get() : 1,
  }))

  return (
    <View style={{flex: 1}}>
      {/* Reaches under the side status column the app is padded off (folded iPhone Duo). */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            left: -bleed.left,
            right: -bleed.right,
            backgroundColor: midTable ? '#332b4a' : isDark ? colors.darkest : colors.canvasLight,
          },
        ]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, textureStyle]}>
          <Image
            source={midTable ? textureMid : isDark ? textureDark : textureLight}
            resizeMode="cover"
            fadeDuration={0}
            style={styles.texture}
            onLoad={onDisplay}
          />
        </Animated.View>
      </View>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  texture: {
    width: '100%',
    height: '100%',
  },
})
