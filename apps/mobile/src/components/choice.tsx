import {Host, Picker} from '@expo/ui'
import {View} from 'react-native'
import {colors} from '@whocards/tokens'

import {PILL} from '@/lib/sheet-theme'

export type ChoiceProps<T extends string> = {
  /** Names the setting: the screen reader's label, and the Android dialog's title. */
  label: string
  options: readonly {value: T; label: string}[]
  current: T
  onSelect: (value: T) => void
  enabled?: boolean
  /** Sits on a grey pill, like the Daily question time. */
  pill?: boolean
  isDark: boolean
}

/** One pick from a list, as the platform does it. Here: iOS's popup menu, which sets the value and closes. */
export const Choice = <T extends string>({
  label,
  options,
  current,
  onSelect,
  enabled,
  pill = false,
  isDark,
}: ChoiceProps<T>) => {
  const picker = (
    <Host
      matchContents
      colorScheme={isDark ? 'dark' : 'light'}
      seedColor={isDark ? colors.accentOnDark : colors.accentOnLight}
    >
      <Picker
        selectedValue={current}
        onValueChange={onSelect}
        accessibilityLabel={label}
        enabled={enabled}
      >
        {options.map((option) => (
          <Picker.Item key={option.value} label={option.label} value={option.value} />
        ))}
      </Picker>
    </Host>
  )
  return pill ? <View className={`${PILL} px-1`}>{picker}</View> : picker
}
