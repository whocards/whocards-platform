import WheelPicker from '@quidone/react-native-wheel-picker'
import {useState} from 'react'
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native'
import {colors} from '@whocards/tokens'

import {selection} from '@/lib/haptics'
import {useT} from '@/lib/i18n'

const pad = (n: number) => String(n).padStart(2, '0')
const range = (from: number, to: number) => Array.from({length: to - from + 1}, (_, i) => from + i)

const HOURS_24 = range(0, 23).map((value) => ({value, label: pad(value)}))
const HOURS_12 = range(1, 12).map((value) => ({value, label: String(value)}))
const MINUTES = range(0, 59).map((value) => ({value, label: pad(value)}))
const PERIODS = [
  {value: 0, label: 'AM'},
  {value: 12, label: 'PM'},
]

/** A 24-hour hour as the 12-hour wheels show it: 1-12 plus AM (0) or PM (12). */
export const toTwelve = (hour: number) => ({hour: hour % 12 || 12, period: hour < 12 ? 0 : 12})
export const fromTwelve = (hour: number, period: number) => (hour % 12) + period

const ITEM_HEIGHT = 44
// Five rows turn the wheel; the outer two are mostly foreshortened air, so the card shows four.
const CARD_HEIGHT = ITEM_HEIGHT * 4
// Brighter than the sheet behind it, so the card reads as on top in both themes.
const CARD_LIGHT = '#ffffff'
const CARD_DARK = '#3b3949'

type Props = {
  hour: number
  minute: number
  uses24Hour: boolean
  isDark: boolean
  onChange: (time: {hour: number; minute: number}) => void
  onClose: () => void
}

/** Android's Daily question time: just the wheels, in Android's centred-dialog spot, saved as each settles; a tap outside closes. In a Modal so the wheel never fights the sheet's swipe. */
export const DailyTimeWheel = ({hour, minute, uses24Hour, isDark, onChange, onClose}: Props) => {
  const t = useT()
  // Mounted only while open, so each open starts from the saved time.
  const [draft, setDraft] = useState({hour, minute})
  const pick = (next: {hour: number; minute: number}) => {
    setDraft(next)
    onChange(next)
  }

  const twelve = toTwelve(draft.hour)
  const textColor = isDark ? colors.white : colors.darker
  const wheel = {
    width: 72,
    itemHeight: ITEM_HEIGHT,
    visibleItemCount: 5,
    itemTextStyle: {color: textColor, fontFamily: 'golos-text', fontSize: 22},
    // The selection band sits over the text, so it must stay see-through.
    overlayItemStyle: {backgroundColor: isDark ? '#ffffff' : colors.gray.DEFAULT, opacity: 0.12},
    onValueChanging: () => selection(),
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center">
        {/* A sibling behind the card, not its parent: a touchable above the wheels takes a slow drag away from their scroll on Android. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('a11y.close')}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
          className="bg-black/40"
        />
        <View
          className="flex-row items-center gap-2 overflow-hidden rounded-2xl px-3"
          style={{
            height: CARD_HEIGHT,
            backgroundColor: isDark ? CARD_DARK : CARD_LIGHT,
            elevation: 12,
          }}
        >
          {uses24Hour ? (
            <WheelPicker
              {...wheel}
              data={HOURS_24}
              value={draft.hour}
              onValueChanged={({item}) => pick({...draft, hour: item.value})}
            />
          ) : (
            <WheelPicker
              {...wheel}
              data={HOURS_12}
              value={twelve.hour}
              onValueChanged={({item}) =>
                pick({...draft, hour: fromTwelve(item.value, twelve.period)})
              }
            />
          )}
          <Text style={{color: textColor, fontSize: 22}}>:</Text>
          <WheelPicker
            {...wheel}
            data={MINUTES}
            value={draft.minute}
            onValueChanged={({item}) => pick({...draft, minute: item.value})}
          />
          {uses24Hour ? null : (
            <WheelPicker
              {...wheel}
              data={PERIODS}
              value={twelve.period}
              onValueChanged={({item}) =>
                pick({...draft, hour: fromTwelve(twelve.hour, item.value)})
              }
            />
          )}
        </View>
      </View>
    </Modal>
  )
}
