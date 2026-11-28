import {DateTimePicker} from '@expo/ui/community/datetime-picker'
import {colors} from '@whocards/tokens'

export type DailyTimeProps = {
  value: Date
  enabled: boolean
  onChange: (date: Date) => void
  isDark: boolean
}

/** The Daily question time, as the platform picks one. Here: iOS's compact picker, inline in the row. */
export const DailyTime = ({value, enabled, onChange, isDark}: DailyTimeProps) => (
  <DateTimePicker
    value={value}
    mode="time"
    display="compact"
    disabled={!enabled}
    themeVariant={isDark ? 'dark' : 'light'}
    accentColor={isDark ? colors.accentOnDark : colors.accentOnLight}
    onValueChange={(_, date) => onChange(date)}
  />
)
