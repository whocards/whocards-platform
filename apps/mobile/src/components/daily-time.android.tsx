import {getCalendars} from 'expo-localization'
import {useState} from 'react'
import {Pressable, Text} from 'react-native'
import DatePicker from 'react-native-date-picker'
import {colors} from '@whocards/tokens'

import {useT} from '@/lib/i18n'
import {PILL} from '@/lib/sheet-theme'

import type {DailyTimeProps} from './daily-time'

// Follows the phone's 12/24-hour setting, as the dialog does.
const formatTime = (time: Date) =>
  time.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: getCalendars()[0]?.uses24hourClock === false,
  })

/** Android's take on DailyTime: the time on a pill, and a tap opens the time dialog. */
export const DailyTime = ({value, enabled, onChange, isDark}: DailyTimeProps) => {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={!enabled}
        accessibilityRole="button"
        accessibilityLabel={t('settings.time', {time: formatTime(value)})}
        accessibilityState={{disabled: !enabled}}
        className={`${PILL} px-3 py-1.5 ${enabled ? '' : 'opacity-40'}`}
      >
        <Text className="text-darker dark:text-white font-sans text-base font-semibold">
          {formatTime(value)}
        </Text>
      </Pressable>
      <DatePicker
        modal
        open={open}
        date={value}
        mode="time"
        is24hourSource="device"
        theme={isDark ? 'dark' : 'light'}
        buttonColor={isDark ? colors.accentOnDark : colors.accentOnLight}
        title={t('settings.dailyQuestion')}
        confirmText={t('settings.timeConfirm')}
        cancelText={t('settings.timeCancel')}
        onConfirm={(date) => {
          setOpen(false)
          onChange(date)
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}
