import WheelPicker from '@quidone/react-native-wheel-picker'
import {useState} from 'react'
import {Modal, Pressable, Text, View} from 'react-native'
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

type Props = {
  hour: number
  minute: number
  uses24Hour: boolean
  isDark: boolean
  onCancel: () => void
  onDone: (time: {hour: number; minute: number}) => void
}

/** Android's Daily question time: wheels in a small dialog over the Settings sheet (a wheel inside the draggable sheet would fight its swipe). */
export const DailyTimeWheel = ({hour, minute, uses24Hour, isDark, onCancel, onDone}: Props) => {
  const t = useT()
  // Mounted only while open, so each open starts from the saved time.
  const [draft, setDraft] = useState({hour, minute})

  const twelve = toTwelve(draft.hour)
  const textColor = isDark ? colors.white : colors.darker
  const wheel = {
    itemHeight: 44,
    visibleItemCount: 5,
    itemTextStyle: {color: textColor, fontFamily: 'golos-text', fontSize: 22},
    overlayItemStyle: {
      backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : colors.gray.lighter,
      opacity: 1,
    },
    onValueChanging: () => selection(),
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.cancel')}
        onPress={onCancel}
        className="flex-1 items-center justify-center bg-black/50 px-8"
      >
        {/* Swallows taps so only the dimmed backdrop cancels. */}
        <Pressable
          onPress={() => {}}
          accessible={false}
          className="w-full max-w-sm rounded-3xl px-6 pb-3 pt-6"
          style={{backgroundColor: isDark ? colors.dark : colors.white}}
        >
          <Text className="text-darker dark:text-white mb-4 font-sans text-xl">
            {t('settings.dailyQuestion')}
          </Text>
          <View className="flex-row items-center justify-center gap-2">
            {uses24Hour ? (
              <WheelPicker
                {...wheel}
                width={72}
                data={HOURS_24}
                value={draft.hour}
                onValueChanged={({item}) => setDraft((d) => ({...d, hour: item.value}))}
              />
            ) : (
              <WheelPicker
                {...wheel}
                width={72}
                data={HOURS_12}
                value={twelve.hour}
                onValueChanged={({item}) =>
                  setDraft((d) => ({...d, hour: fromTwelve(item.value, toTwelve(d.hour).period)}))
                }
              />
            )}
            <Text style={{color: textColor, fontSize: 22}}>:</Text>
            <WheelPicker
              {...wheel}
              width={72}
              data={MINUTES}
              value={draft.minute}
              onValueChanged={({item}) => setDraft((d) => ({...d, minute: item.value}))}
            />
            {uses24Hour ? null : (
              <WheelPicker
                {...wheel}
                width={72}
                data={PERIODS}
                value={twelve.period}
                onValueChanged={({item}) =>
                  setDraft((d) => ({...d, hour: fromTwelve(toTwelve(d.hour).hour, item.value)}))
                }
              />
            )}
          </View>
          <View className="mt-3 flex-row justify-end gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              hitSlop={8}
              className="px-4 py-3"
            >
              <Text
                className="font-sans text-base font-semibold"
                style={{color: isDark ? colors.accentOnDark : colors.accentOnLight}}
              >
                {t('common.cancel')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onDone(draft)}
              hitSlop={8}
              className="px-4 py-3"
            >
              <Text
                className="font-sans text-base font-semibold"
                style={{color: isDark ? colors.accentOnDark : colors.accentOnLight}}
              >
                {t('common.done')}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
