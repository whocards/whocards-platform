import {useEffect, useMemo, useRef, useState} from 'react'
import {Text, View} from 'react-native'
import type {TextStyle} from 'react-native'
import type {AnimatedStyle, SharedValue} from 'react-native-reanimated'
import Animated, {
  cancelAnimation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {getDirection} from '@whocards/decks'
import {colors} from '@whocards/tokens'

import type {CardAnimation} from '@/lib/card-animation-store'
import {useIsDark} from '@/lib/color-scheme'
import {MOTION_DURATION, MOTION_EASING, motionDuration} from '@/lib/motion'

// Per-script question face. golos-text (the brand body face) covers Latin + Cyrillic;
// Hebrew and CJK get their bundled Noto faces, the CJK ones subset to the decks' glyphs
// (scripts/subset-cjk-fonts.py).
export const SCRIPT_FONTS: Record<string, string> = {
  he: 'noto-sans-hebrew',
  zh: 'noto-sans-chinese',
  jp: 'noto-sans-japanese',
}

/** The font family for a question in `language`. */
export const questionFontFamily = (language: string): string =>
  SCRIPT_FONTS[language] ?? 'golos-text'

// --- dynamic question sizing: grow the text to fill its box, recomputed on rotation ---
export const LINE_HEIGHT_RATIO = 1.15
// average glyph advance / line height as fractions of the font size (semibold sans)
const CHAR_WIDTH_RATIO = 0.54
// CJK has no spaces (a sentence wraps glyph by glyph) and its glyphs are full-width
const CJK_CHAR_WIDTH_RATIO = 1
const CJK_RE = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/
// fraction of the box the text aims to cover — kept well under 1 so ragged wrapping
// and real-device font metrics (taller than this estimate) still leave breathing room
const FILL = 0.5
const MIN_FONT = 22
const MAX_FONT = 96

/**
 * Largest font that lets `text` fill — without overflowing — a `width`×`height` box.
 * Derived from area (chars × glyph area ≈ filled area, so font ∝ √(area / chars)), then
 * capped so the longest single word still fits on one line. Orientation falls out for
 * free: rotating swaps width/height, the box changes, and the size is recomputed.
 *
 * `minFont` overrides the floor (default MIN_FONT) — split halves (2 languages or
 * Tabletop) pass a lower floor because each half gets ~50% of the box height.
 */
export const fitFontSize = (
  text: string,
  width: number,
  height: number,
  minFont: number = MIN_FONT
) => {
  if (width <= 0 || height <= 0) return minFont
  const trimmed = text.trim()
  const chars = Math.max(trimmed.length, 1)
  const cjk = CJK_RE.test(trimmed)
  const ratio = cjk ? CJK_CHAR_WIDTH_RATIO : CHAR_WIDTH_RATIO
  const raw = Math.sqrt((FILL * width * height) / (chars * ratio * LINE_HEIGHT_RATIO))
  // cap so the longest word fills ~90% of the width — a margin on the widest lines too
  const longestWord = cjk
    ? 1
    : trimmed.split(/\s+/).reduce((max, word) => Math.max(max, word.length), 1)
  const widthCap = (width * 0.9) / (longestWord * ratio)
  return Math.round(Math.max(minFont, Math.min(MAX_FONT, raw, widthCap)))
}

/** Greedy word-wrap height at fitFontSize's glyph metrics, on the raw text LanguageBlock renders. */
export const estimateBlockHeight = (text: string, fontSize: number, width: number) => {
  let lines = 0
  for (const paragraph of text.split('\n')) {
    const ratio = CJK_RE.test(paragraph) ? CJK_CHAR_WIDTH_RATIO : CHAR_WIDTH_RATIO
    const maxChars = Math.max(1, Math.floor(width / (fontSize * ratio)))
    const words = paragraph.split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      lines += 1
      continue
    }
    let lineLen = 0
    for (const word of words) {
      if (word.length > maxChars) {
        if (lineLen > 0) lines += 1
        lines += Math.floor(word.length / maxChars)
        lineLen = word.length % maxChars
        continue
      }
      const needed = lineLen === 0 ? word.length : lineLen + 1 + word.length
      if (needed <= maxChars) {
        lineLen = needed
      } else {
        lines += 1
        lineLen = word.length
      }
    }
    if (lineLen > 0) lines += 1
  }
  return lines * fontSize * LINE_HEIGHT_RATIO
}

const PRIMARY_SHARE = [1, 0.65, 0.55] as const
const SECONDARY_MIN = 16
const SECONDARY_MAX = 34
const SECONDARY_RATIO = 0.5
const SECONDARY_RATIO_HEADROOM_BONUS = 0.15

/**
 * The secondary language's font size, as a fraction of the (already-fit) primary
 * `primaryFontSize` — kept exported for existing sizing invariants.
 */
export const fitSecondaryFontSize = (primaryFontSize: number, primaryMinFont: number) => {
  const headroom = Math.max(
    0,
    Math.min(1, (primaryFontSize - primaryMinFont) / (MAX_FONT - primaryMinFont))
  )
  const ratio = SECONDARY_RATIO + headroom * SECONDARY_RATIO_HEADROOM_BONUS
  return Math.round(Math.max(SECONDARY_MIN, Math.min(SECONDARY_MAX, primaryFontSize * ratio)))
}

// --- Split layout (shared by 2 languages and Tabletop mode): the box splits evenly
// around the violet divider, so both halves sit at the exact same symmetric distance
// from the bar. Tabletop simply rotates the top half 180° (or mirrors primary if 1 lang).
const MIN_FONT_MIRRORED = 16
export const MIRROR_GAP = 28
export const SECONDARY_GAP = 14

type LanguageText = {language: string; text: string}

const MAX_FONT_SCALE = 4
const FONT_SCALE_STEP = 0.05
const CAP_HEADROOM = 0.85

const estimateStackHeight = (
  text: string,
  shown: LanguageText[],
  fontSize: number,
  secondaryFont: number,
  width: number
) =>
  estimateBlockHeight(text, fontSize, width) +
  shown.reduce(
    (sum, s) => sum + SECONDARY_GAP + estimateBlockHeight(s.text, secondaryFont, width),
    0
  )

/** Font sizes for one face, plus the largest OS text scale (never below 1) that still fits its box. */
export const fitStack = ({
  text,
  secondaries,
  width,
  height,
  compact = false,
}: {
  text: string
  secondaries: LanguageText[]
  width: number
  height: number
  compact?: boolean
}) => {
  const minFont = compact ? MIN_FONT_MIRRORED : MIN_FONT
  const share = PRIMARY_SHARE[Math.min(secondaries.length, PRIMARY_SHARE.length - 1)] ?? 1
  const fontSize = fitFontSize(text, width, height * share, minFont)
  const secondaryFont = fitSecondaryFontSize(fontSize, minFont)
  const fits = (scale: number) =>
    estimateStackHeight(text, secondaries, fontSize * scale, secondaryFont * scale, width) <=
    height * CAP_HEADROOM
  let scale = MAX_FONT_SCALE
  while (scale > 1 && !fits(scale)) scale = Math.round((scale - FONT_SCALE_STEP) * 100) / 100
  return {fontSize, secondaryFont, maxFontSizeMultiplier: Math.max(1, scale)}
}

type QuestionTextProps = {
  text: string
  language: string
  /** The measured box the question grows to fill (see fitFontSize). */
  box: {width: number; height: number}
  /**
   * Stable Question identity (e.g. questionId). Changing `questionKey` updates the face
   * immediately (Classic Flip/Slide owns that transition); keeping `questionKey` while
   * changing language/secondaries/mirrored animates only the changed half cleanly.
   */
  questionKey?: string
  /**
   * Active Card animation setting (`'slide'` | `'flip'`): determines whether in-place
   * language & Tabletop swaps slide into/out of the divider or flip via rotateX/rotateY.
   */
  cardAnimation?: CardAnimation
  /**
   * Secondary display language rendered in the unified 50/50 split layout.
   */
  secondaries?: LanguageText[]
  /**
   * Tabletop mode (issue #148, a Display setting): rotates the top half 180° so two
   * sides of a flat phone can each read one half (secondary on top when set, or
   * mirrored primary when playing in one language).
   */
  mirrored?: boolean
  /**
   * Classic play (issue #173, final): follows the Theme Display setting (`darker` in
   * Light, `white` in Dark). Card surfaces omit this and stay white on the dark Card.
   */
  themedText?: boolean
  /**
   * Optional 0→1 Game-switch progress (`0 = Classic`, `1 = Card`): smoothly morphs text
   * ink from themed Classic (`darker` in Light) to Card `white` with zero fade.
   */
  morphColor?: SharedValue<number>
  /**
   * Optional 0→1 Classic mid-flip peak (`0 = resting`, `1 = 90° edge-on`): when the
   * split divider is visible, shrinks it horizontally into the quiet vertical mid-flip bar.
   */
  flipMid?: SharedValue<number>
  /** Reports the rendered Single-language content height (Classic flip spine, Game switch pose). */
  onContentHeight?: (height: number) => void
  /**
   * 1 = Single-language text vertically centered inside a `box`-tall face (Classic play),
   * 0 = top-aligned (Pick a Card); the Game switch moves it between the two. Omitted: the
   * face is only as tall as its text and the caller aligns it.
   */
  verticalCenter?: SharedValue<number>
}

// Gendered endings ("вољен/а", "amado/a") keep to the slash's line: iOS and Android allow a break after "/".
export const joinAfterSlash = (text: string) => text.replace(/\/(?=\S)/g, '/\u2060')

/** One language's text block with the right script font, bidi direction, and alignment. */
const LanguageBlock = ({
  text,
  language,
  fontSize,
  maxFontSizeMultiplier,
  themedText,
  morphColor,
  fontStyle,
}: LanguageText & {
  fontSize: number
  maxFontSizeMultiplier: number
  themedText?: boolean
  morphColor?: SharedValue<number>
  fontStyle?: AnimatedStyle<TextStyle>
}) => {
  const direction = getDirection(language)
  const isDark = useIsDark()

  const animatedColor = useAnimatedStyle(() => {
    if (!morphColor) return {}
    return {
      color: isDark
        ? colors.white
        : interpolateColor(morphColor.get(), [0.18, 0.68], [colors.darker, colors.white]),
    }
  })

  const textAlign: 'right' | 'left' = direction === 'rtl' ? 'right' : 'left'
  const baseStyle = {
    fontSize,
    lineHeight: fontSize * LINE_HEIGHT_RATIO,
    writingDirection: direction,
    // writingDirection sets the bidi base direction but not paragraph
    // alignment in RN — RTL (Hebrew) needs textAlign to right-align
    textAlign,
    fontFamily: questionFontFamily(language),
  }

  if (morphColor || fontStyle) {
    return (
      <Animated.Text
        // A fresh node per resize, so Reanimated's animated fontSize never outlives the transition.
        key={fontStyle ? 'resizing' : 'rest'}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        style={[
          baseStyle,
          morphColor
            ? animatedColor
            : {color: themedText && !isDark ? colors.darker : colors.white},
          fontStyle,
        ]}
      >
        {joinAfterSlash(text)}
      </Animated.Text>
    )
  }

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      className={themedText ? 'text-darker dark:text-white' : 'text-white'}
      style={baseStyle}
    >
      {joinAfterSlash(text)}
    </Text>
  )
}

type QuestionFaceProps = {
  text: string
  language: string
  box: {width: number; height: number}
  /** The lower font floor of a split half (see MIN_FONT_MIRRORED). */
  compact?: boolean
  themedText?: boolean
  morphColor?: SharedValue<number>
  /** UI-thread fontSize/lineHeight while the primary resizes between Single and its split half. */
  fontStyle?: AnimatedStyle<TextStyle>
}

/** One language sized to fill `box`. Shared by single-language and split halves. */
const QuestionFace = ({
  text,
  language,
  box,
  compact = false,
  themedText,
  morphColor,
  fontStyle,
}: QuestionFaceProps) => {
  const {fontSize, maxFontSizeMultiplier} = useMemo(
    () => fitStack({text, secondaries: [], width: box.width, height: box.height, compact}),
    [text, box.width, box.height, compact]
  )
  return (
    <LanguageBlock
      text={text}
      language={language}
      fontSize={fontSize}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      themedText={themedText}
      morphColor={morphColor}
      fontStyle={fontStyle}
    />
  )
}

/**
 * The seam between split halves (2 languages or Tabletop). Three concentric violet
 * bars create soft tapered ends without a gradient dependency. When `flipMid` peaks
 * at 90° during a Classic flip, the horizontal bar smoothly shrinks into the quiet
 * vertical mid-violet bar rendered outside the rotating layer.
 */
export const SplitDivider = ({
  reveal,
  flipMid,
}: {
  reveal?: SharedValue<number>
  flipMid?: SharedValue<number>
}) => {
  const horizStyle = useAnimatedStyle(() => {
    const rev = reveal ? interpolate(reveal.get(), [0.55, 0.95], [0, 1], 'clamp') : 1
    const mid = flipMid ? flipMid.get() : 0
    return {
      opacity: rev * Math.max(0, 1 - mid * 1.15),
      transform: [{scaleX: Math.max(0.04, rev * (1 - mid * 0.95))}],
    }
  })

  return (
    <View style={{height: MIRROR_GAP}} className="items-center justify-center">
      <Animated.View
        className="items-center justify-center"
        style={[{width: 96, height: 4}, horizStyle]}
      >
        <View className="bg-primary-dark/10 absolute h-full w-full rounded-full" />
        <View className="bg-primary-dark/25 absolute h-full rounded-full" style={{width: 56}} />
        <View className="bg-primary-dark/50 absolute h-full rounded-full" style={{width: 22}} />
      </Animated.View>
    </View>
  )
}

type SplitSnapshot = {
  questionKey: string | undefined
  text: string
  language: string
  secondaryText: string | undefined
  secondaryLang: string | undefined
  mirrored: boolean
  isSplit: boolean
}

const halvesOf = (snap: SplitSnapshot) => {
  // Language assignment (issue #366):
  // - Tabletop (`mirrored`): near/bottom upright = primary, far/top rotated 180° = secondary (or mirrored primary).
  // - Upright 2 languages: top = primary, bottom = secondary.
  const topText = snap.mirrored ? (snap.secondaryText ?? snap.text) : snap.text
  const topLang = snap.mirrored ? (snap.secondaryLang ?? snap.language) : snap.language
  const bottomText = snap.mirrored ? snap.text : (snap.secondaryText ?? snap.text)
  const bottomLang = snap.mirrored ? snap.language : (snap.secondaryLang ?? snap.language)
  const topIsDuplicate = snap.mirrored && snap.secondaryText === undefined
  return {topText, topLang, bottomText, bottomLang, topIsDuplicate}
}

const sameSnapshot = (a: SplitSnapshot, b: SplitSnapshot) =>
  a.questionKey === b.questionKey &&
  a.text === b.text &&
  a.language === b.language &&
  a.secondaryText === b.secondaryText &&
  a.secondaryLang === b.secondaryLang &&
  a.mirrored === b.mirrored &&
  a.isSplit === b.isSplit

type ClipMask = {top: boolean; bottom: boolean}

/**
 * The question face: single language fills its box; with a second language or
 * Tabletop mode, the box splits evenly around the violet divider with exact
 * symmetric spacing above and below the bar.
 *
 * Transitions across all 4 states (1-lang, 1-lang Tabletop, 2-lang upright, 2-lang Tabletop)
 * + primary language changes:
 * - Single ↔ Split: the primary smoothly scales & glides between single-language size/center
 *   and its split half (left/RTL-edge locked, zero hard size jump!), while ONLY the emerging /
 *   departing half slides cleanly out from / into the seam (full halfHeight tuck, zero overlap).
 * - Split ↔ Split & language changes: any unchanged half stays 0px still; ONLY the changed
 *   half(ves) animate using the user's `Card animation` setting:
 *   - `'slide'`: outgoing tucks cleanly into the divider, swaps behind it, incoming slides back out.
 *   - `'flip'`: quiet `rotateX` (split) / `rotateY` (single-lang) flip swapping at 90° edge-on.
 */
export const QuestionText = ({
  text,
  language,
  box,
  questionKey,
  cardAnimation = 'slide',
  secondaries = [],
  mirrored = false,
  themedText = false,
  morphColor,
  flipMid,
  onContentHeight,
  verticalCenter,
}: QuestionTextProps) => {
  const reduceMotion = useReducedMotion()
  const shown = secondaries.filter((entry) => entry.text)
  const secondaryEntry = shown[0]
  const isSplit = mirrored || secondaryEntry !== undefined

  const incoming: SplitSnapshot = useMemo(
    () => ({
      questionKey,
      text,
      language,
      secondaryText: secondaryEntry?.text,
      secondaryLang: secondaryEntry?.language,
      mirrored,
      isSplit,
    }),
    [questionKey, text, language, secondaryEntry?.text, secondaryEntry?.language, mirrored, isSplit]
  )

  // `displayed` holds the currently rendered layout/content so frame 0 of a Tabletop or
  // language change never flashes the new state before a flip/slide reaches its midpoint.
  const [displayed, setDisplayed] = useState<SplitSnapshot>(incoming)
  const displayedRef = useRef<SplitSnapshot>(incoming)
  const pendingRef = useRef<SplitSnapshot | null>(null)

  // Sync immediately when navigating to a different Question (Classic Flip/Slide owns that motion).
  const isNewQuestion =
    questionKey !== undefined
      ? displayed.questionKey !== questionKey
      : displayed.text !== text && displayed.language === language

  const activeSnap = isNewQuestion ? incoming : displayed

  // Active clipping mask: enabled ONLY on halves currently sliding behind the divider so
  // resting text, resizing primary, and 3D flips never get clipped by half-box bounds.
  const [clipMask, setClipMask] = useState<ClipMask>({top: false, bottom: false})
  // True only while the primary resizes between Single and its split half.
  const [resizing, setResizing] = useState(false)

  // 0 = collapsed behind seam (single-lang pose), 1 = full resting split.
  const splitProgress = useSharedValue(activeSnap.isSplit ? 1 : 0)
  // The primary's own 0→1 (Single → its half), so a collapse can finish resizing before the tail.
  const resizeProgress = useSharedValue(activeSnap.isSplit ? 1 : 0)

  // Per-half in-place swap progress (0 = rest, ±1 = 90° edge-on for flip OR tucked behind divider for slide).
  const topFlip = useSharedValue(0)
  const bottomFlip = useSharedValue(0)
  const topSlide = useSharedValue(0)
  const bottomSlide = useSharedValue(0)

  // Single-language primary-language swap (when 1 language changes e.g. EN → ES).
  const singleSwapFlip = useSharedValue(0)
  const singleSwapSlide = useSharedValue(0)
  // Monotonic id so any already-queued runOnJS callback from a superseded transition is ignored.
  const transitionIdRef = useRef(0)

  const halfHeight = Math.max(0, (box.height - MIRROR_GAP) / 2)
  const halfBox = useMemo(() => ({width: box.width, height: halfHeight}), [box.width, halfHeight])

  useEffect(() => {
    const prev = displayedRef.current

    const snapTo = (snap: SplitSnapshot) => {
      transitionIdRef.current += 1
      cancelAnimation(splitProgress)
      cancelAnimation(resizeProgress)
      cancelAnimation(topFlip)
      cancelAnimation(bottomFlip)
      cancelAnimation(topSlide)
      cancelAnimation(bottomSlide)
      cancelAnimation(singleSwapFlip)
      cancelAnimation(singleSwapSlide)
      splitProgress.set(snap.isSplit ? 1 : 0)
      resizeProgress.set(snap.isSplit ? 1 : 0)
      topFlip.set(0)
      bottomFlip.set(0)
      topSlide.set(0)
      bottomSlide.set(0)
      singleSwapFlip.set(0)
      singleSwapSlide.set(0)
      setClipMask({top: false, bottom: false})
      setResizing(false)
    }

    if (sameSnapshot(prev, incoming)) {
      // Switched back before the pending swap landed: cancelled callbacks never commit, so settle on what is shown.
      if (pendingRef.current && !sameSnapshot(pendingRef.current, incoming)) {
        pendingRef.current = null
        snapTo(prev)
      }
      return
    }

    const commit = (next: SplitSnapshot) => {
      pendingRef.current = null
      displayedRef.current = next
      setDisplayed(next)
    }

    const dur = motionDuration(MOTION_DURATION.layoutSplit, reduceMotion)
    const navigated =
      incoming.questionKey !== undefined
        ? prev.questionKey !== incoming.questionKey
        : prev.text !== incoming.text && prev.language === incoming.language

    // Different Question or Reduce Motion: snap cleanly with zero split/flip animation.
    if (navigated || dur === 0) {
      snapTo(incoming)
      commit(incoming)
      return
    }

    // Until commit() runs, switching back to what is shown must drop this target.
    const transitionId = (transitionIdRef.current += 1)
    pendingRef.current = incoming

    const useSlide = cardAnimation === 'slide'

    // Case 1: Single → Split (S1 → S2 / S3 / S4)
    // Primary resizes into its half while only the emerging half slides out from the seam.
    if (!prev.isSplit && incoming.isSplit) {
      cancelAnimation(splitProgress)
      cancelAnimation(resizeProgress)
      cancelAnimation(topFlip)
      cancelAnimation(bottomFlip)
      cancelAnimation(topSlide)
      cancelAnimation(bottomSlide)
      cancelAnimation(singleSwapFlip)
      cancelAnimation(singleSwapSlide)
      topFlip.set(0)
      bottomFlip.set(0)
      topSlide.set(0)
      bottomSlide.set(0)
      singleSwapFlip.set(0)
      singleSwapSlide.set(0)
      setClipMask({top: incoming.mirrored, bottom: !incoming.mirrored})
      setResizing(true)
      splitProgress.set(0)
      resizeProgress.set(0)
      commit(incoming)
      const finishEnter = () => {
        if (transitionIdRef.current !== transitionId) return
        setClipMask({top: false, bottom: false})
        setResizing(false)
      }
      resizeProgress.set(withTiming(1, {duration: dur, easing: MOTION_EASING.standard}))
      splitProgress.set(
        withTiming(1, {duration: dur, easing: MOTION_EASING.standard}, (finished) => {
          'worklet'
          if (finished) runOnJS(finishEnter)()
        })
      )
      return
    }

    // Case 2: Split → Single (S2 / S3 / S4 → S1)
    // Leaving half tucks behind the seam while the primary resizes back to its Single pose.
    if (prev.isSplit && !incoming.isSplit) {
      cancelAnimation(splitProgress)
      cancelAnimation(resizeProgress)
      cancelAnimation(topFlip)
      cancelAnimation(bottomFlip)
      cancelAnimation(topSlide)
      cancelAnimation(bottomSlide)
      cancelAnimation(singleSwapFlip)
      cancelAnimation(singleSwapSlide)
      topFlip.set(0)
      bottomFlip.set(0)
      topSlide.set(0)
      bottomSlide.set(0)
      singleSwapFlip.set(0)
      singleSwapSlide.set(0)
      setClipMask({top: prev.mirrored, bottom: !prev.mirrored})
      setResizing(true)
      splitProgress.set(1)
      resizeProgress.set(1)
      const finishCollapse = () => {
        if (transitionIdRef.current !== transitionId) return
        setClipMask({top: false, bottom: false})
        setResizing(false)
        commit(incoming)
      }
      // Leaving half clears the seam first, so the growing primary never overlaps it, and the
      // whole collapse lands at 70% of the split duration instead of in a slow tail.
      splitProgress.set(
        withTiming(0, {duration: Math.round(dur * 0.55), easing: MOTION_EASING.standard})
      )
      resizeProgress.set(
        withTiming(
          0,
          {duration: Math.round(dur * 0.7), easing: MOTION_EASING.standard},
          (finished) => {
            'worklet'
            if (finished) runOnJS(finishCollapse)()
          }
        )
      )
      return
    }

    // Case 3: Split → Split (S2 ↔ S4, S3 ↔ S4, or primary/secondary language change while split)
    // Keep any unchanged half 100% still; animate ONLY the changed half(ves) using Slide or Flip!
    if (prev.isSplit && incoming.isSplit) {
      const prevH = halvesOf(prev)
      const nextH = halvesOf(incoming)
      const topChanged =
        prevH.topText !== nextH.topText ||
        prevH.topLang !== nextH.topLang ||
        prev.mirrored !== incoming.mirrored
      const bottomChanged =
        prevH.bottomText !== nextH.bottomText || prevH.bottomLang !== nextH.bottomLang

      if (!topChanged && !bottomChanged) {
        commit(incoming)
        return
      }

      const half = Math.round(dur / 2)
      // A collapse still running would otherwise land its Single commit after this swap.
      cancelAnimation(splitProgress)
      cancelAnimation(resizeProgress)
      splitProgress.set(1)
      resizeProgress.set(1)
      cancelAnimation(topFlip)
      cancelAnimation(bottomFlip)
      cancelAnimation(topSlide)
      cancelAnimation(bottomSlide)
      cancelAnimation(singleSwapFlip)
      cancelAnimation(singleSwapSlide)
      topFlip.set(0)
      bottomFlip.set(0)
      topSlide.set(0)
      bottomSlide.set(0)
      singleSwapFlip.set(0)
      singleSwapSlide.set(0)

      if (useSlide) {
        // Slide mode: changed half(ves) tuck cleanly into the divider, swap behind it, and
        // slide cleanly back out from the divider!
        setClipMask({top: topChanged, bottom: bottomChanged})
        const clearMask = () => {
          if (transitionIdRef.current !== transitionId) return
          setClipMask({top: false, bottom: false})
        }
        const swapSlide = () => {
          if (transitionIdRef.current !== transitionId) return
          commit(incoming)
          if (topChanged) {
            topSlide.set(1)
            topSlide.set(
              withTiming(0, {duration: half, easing: MOTION_EASING.enter}, (finished) => {
                'worklet'
                if (finished) runOnJS(clearMask)()
              })
            )
          }
          if (bottomChanged) {
            bottomSlide.set(1)
            bottomSlide.set(
              withTiming(0, {duration: half, easing: MOTION_EASING.enter}, (finished) => {
                'worklet'
                if (finished && !topChanged) runOnJS(clearMask)()
              })
            )
          }
        }
        if (topChanged) {
          topSlide.set(
            withTiming(1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
              'worklet'
              if (finished) runOnJS(swapSlide)()
            })
          )
        }
        if (bottomChanged) {
          bottomSlide.set(
            withTiming(1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
              'worklet'
              if (finished && !topChanged) runOnJS(swapSlide)()
            })
          )
        }
      } else {
        // Flip mode: changed half(ves) perform a quiet rotateX flip, swapping at 90° edge-on.
        setClipMask({top: false, bottom: false})
        const swapFlip = () => {
          if (transitionIdRef.current !== transitionId) return
          commit(incoming)
          if (topChanged) {
            topFlip.set(-1)
            topFlip.set(withTiming(0, {duration: half, easing: MOTION_EASING.enter}))
          }
          if (bottomChanged) {
            bottomFlip.set(-1)
            bottomFlip.set(withTiming(0, {duration: half, easing: MOTION_EASING.enter}))
          }
        }
        if (topChanged) {
          topFlip.set(
            withTiming(1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
              'worklet'
              if (finished) runOnJS(swapFlip)()
            })
          )
        }
        if (bottomChanged) {
          bottomFlip.set(
            withTiming(1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
              'worklet'
              if (finished && !topChanged) runOnJS(swapFlip)()
            })
          )
        }
      }
      return
    }

    // Case 4: Single → Single (primary language changed while in 1-language view)
    // Respects Card animation: Slide slides out/in cleanly; Flip rotates quietly in place.
    const half = Math.round(dur / 2)
    cancelAnimation(singleSwapFlip)
    cancelAnimation(singleSwapSlide)
    singleSwapFlip.set(0)
    singleSwapSlide.set(0)

    if (useSlide) {
      const swapSingleSlide = () => {
        if (transitionIdRef.current !== transitionId) return
        commit(incoming)
        singleSwapSlide.set(1)
        singleSwapSlide.set(withTiming(0, {duration: half, easing: MOTION_EASING.enter}))
      }
      singleSwapSlide.set(
        withTiming(-1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
          'worklet'
          if (finished) runOnJS(swapSingleSlide)()
        })
      )
    } else {
      const swapSingleFlip = () => {
        if (transitionIdRef.current !== transitionId) return
        commit(incoming)
        singleSwapFlip.set(-1)
        singleSwapFlip.set(withTiming(0, {duration: half, easing: MOTION_EASING.enter}))
      }
      singleSwapFlip.set(
        withTiming(1, {duration: half, easing: MOTION_EASING.exit}, (finished) => {
          'worklet'
          if (finished) runOnJS(swapSingleFlip)()
        })
      )
    }
  }, [
    incoming,
    cardAnimation,
    reduceMotion,
    splitProgress,
    resizeProgress,
    topFlip,
    bottomFlip,
    topSlide,
    bottomSlide,
    singleSwapFlip,
    singleSwapSlide,
  ])

  // Primary fontSize and spacers share resizeProgress on the UI thread: 0 is exactly the Single layout.
  const primaryText = activeSnap.text
  const singleFont = useMemo(
    () =>
      fitStack({text: primaryText, secondaries: [], width: box.width, height: box.height}).fontSize,
    [primaryText, box.width, box.height]
  )
  const splitFont = useMemo(
    () =>
      fitStack({
        text: primaryText,
        secondaries: [],
        width: halfBox.width,
        height: halfBox.height,
        compact: true,
      }).fontSize,
    [primaryText, halfBox.width, halfBox.height]
  )
  const resizeFontStyle = useAnimatedStyle(() => {
    const size = interpolate(resizeProgress.get(), [0, 1], [singleFont, splitFont])
    return {fontSize: size, lineHeight: size * LINE_HEIGHT_RATIO}
  }, [singleFont, splitFont])

  // Primary above the seam (upright): text bottom on the seam at p = 1, Single pose at p = 0.
  const seamTravel = halfHeight + MIRROR_GAP
  // Lead flexGrow c against a trail of 1 puts the Single pose c / (1 + c) of the way down: centered at 1, top at 0.
  const singleLeadStyle = useAnimatedStyle(() => ({flexGrow: verticalCenter?.get() ?? 0}))
  const topLeadStyle = useAnimatedStyle(() => {
    const c = verticalCenter?.get() ?? 0
    return {flexGrow: c + (1 - c) * resizeProgress.get()}
  })
  const topTrailStyle = useAnimatedStyle(() => {
    const p = resizeProgress.get()
    return {height: p * seamTravel, flexGrow: 1 - p}
  }, [seamTravel])
  // Primary below the seam (Tabletop): text top on the seam at p = 1.
  const bottomLeadStyle = useAnimatedStyle(() => {
    const p = resizeProgress.get()
    return {height: p * seamTravel, flexGrow: (verticalCenter?.get() ?? 0) * (1 - p)}
  }, [seamTravel])

  const slideOffset = halfHeight
  // One style per role: a worklet branching on `mirrored` runs its stale branch on the toggle frame.
  const topIsEmerging = activeSnap.mirrored
  const bottomIsEmerging = !activeSnap.mirrored
  const topSwapStyle = useAnimatedStyle(
    () => ({
      transform: [
        {perspective: 800},
        {translateY: topSlide.get() * slideOffset},
        {rotateX: `${topFlip.get() * 90}deg`},
      ],
    }),
    [slideOffset]
  )
  const topEmergeStyle = useAnimatedStyle(
    () => ({
      transform: [
        {perspective: 800},
        {
          translateY:
            interpolate(splitProgress.get(), [0.42, 1], [slideOffset, 0], 'clamp') +
            topSlide.get() * slideOffset,
        },
        {rotateX: `${topFlip.get() * 90}deg`},
      ],
    }),
    [slideOffset]
  )
  const bottomSwapStyle = useAnimatedStyle(
    () => ({
      transform: [
        {perspective: 800},
        {translateY: -bottomSlide.get() * slideOffset},
        {rotateX: `${bottomFlip.get() * 90}deg`},
      ],
    }),
    [slideOffset]
  )
  const bottomEmergeStyle = useAnimatedStyle(
    () => ({
      transform: [
        {perspective: 800},
        {
          translateY:
            interpolate(splitProgress.get(), [0.42, 1], [-slideOffset, 0], 'clamp') -
            bottomSlide.get() * slideOffset,
        },
        {rotateX: `${bottomFlip.get() * 90}deg`},
      ],
    }),
    [slideOffset]
  )

  // Single-language primary-language swap style.
  const singleSwapStyle = useAnimatedStyle(() => {
    const flip = singleSwapFlip.get()
    const slide = singleSwapSlide.get()
    // Reanimated keeps a dropped key's last frame, so rest writes the neutral values.
    if (Math.abs(flip) < 0.001 && Math.abs(slide) < 0.001) {
      return {opacity: 1, transform: [{translateX: 0}]}
    }
    if (Math.abs(slide) >= 0.001) {
      return {
        opacity: 1 - Math.abs(slide) * 0.85,
        transform: [{translateX: slide * Math.min(80, box.width * 0.28)}],
      }
    }
    return {
      opacity: 1,
      transform: [{perspective: 800}, {rotateY: `${flip * 90}deg`}],
    }
  })

  if (!activeSnap.isSplit) {
    const face = (
      <Animated.View
        testID="language-swap"
        style={singleSwapStyle}
        onLayout={(event) => onContentHeight?.(event.nativeEvent.layout.height)}
      >
        <QuestionFace
          text={activeSnap.text}
          language={activeSnap.language}
          box={box}
          themedText={themedText}
          morphColor={morphColor}
        />
      </Animated.View>
    )
    if (!verticalCenter) return face
    return (
      <View style={{height: box.height}}>
        <Animated.View style={singleLeadStyle} />
        {face}
        <View style={{flexGrow: 1}} />
      </View>
    )
  }

  const {topText, topLang, bottomText, bottomLang, topIsDuplicate} = halvesOf(activeSnap)
  const primaryIsTop = !activeSnap.mirrored

  return (
    <View>
      {/* Primary spans the whole box from the root, so its p = 0 pose rounds exactly like Single. */}
      <View
        key={primaryIsTop ? 'primary-top' : 'primary-bottom'}
        style={{position: 'absolute', left: 0, right: 0, top: 0, height: box.height}}
      >
        <Animated.View style={primaryIsTop ? topLeadStyle : bottomLeadStyle} />
        <View
          style={{
            overflow: (primaryIsTop ? clipMask.top : clipMask.bottom) ? 'hidden' : 'visible',
          }}
        >
          <Animated.View style={primaryIsTop ? topSwapStyle : bottomSwapStyle}>
            <QuestionFace
              text={primaryIsTop ? topText : bottomText}
              language={primaryIsTop ? topLang : bottomLang}
              box={halfBox}
              compact
              themedText={themedText}
              morphColor={morphColor}
              fontStyle={resizing ? resizeFontStyle : undefined}
            />
          </Animated.View>
        </View>
        {primaryIsTop ? <Animated.View style={topTrailStyle} /> : <View style={{flexGrow: 1}} />}
      </View>
      <View
        accessibilityElementsHidden={topIsDuplicate}
        importantForAccessibility={topIsDuplicate ? 'no-hide-descendants' : 'auto'}
        style={{height: halfHeight, overflow: clipMask.top ? 'hidden' : 'visible'}}
      >
        {topIsEmerging ? (
          <Animated.View
            style={[{position: 'absolute', left: 0, right: 0, bottom: 0}, topEmergeStyle]}
          >
            <View style={{transform: [{rotate: '180deg'}]}}>
              <QuestionFace
                text={topText}
                language={topLang}
                box={halfBox}
                compact
                themedText={themedText}
                morphColor={morphColor}
              />
            </View>
          </Animated.View>
        ) : null}
      </View>
      <SplitDivider reveal={splitProgress} flipMid={flipMid} />
      <View style={{height: halfHeight, overflow: clipMask.bottom ? 'hidden' : 'visible'}}>
        {bottomIsEmerging ? (
          <Animated.View
            style={[{position: 'absolute', left: 0, right: 0, top: 0}, bottomEmergeStyle]}
          >
            <QuestionFace
              text={bottomText}
              language={bottomLang}
              box={halfBox}
              compact
              themedText={themedText}
              morphColor={morphColor}
            />
          </Animated.View>
        ) : null}
      </View>
    </View>
  )
}
