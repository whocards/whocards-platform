/**
 * A JS stand-in for `react-native-date-picker`, mapped in jest.config.js. In modal mode it shows
 * only while open: its confirm button picks 07:30, and its cancel button closes it.
 */
import {Pressable, View} from 'react-native'

type Props = {
  open?: boolean
  date: Date
  confirmText?: string
  cancelText?: string
  is24hourSource?: 'locale' | 'device'
  onConfirm?: (date: Date) => void
  onCancel?: () => void
}

const DatePicker = ({open = false, confirmText, cancelText, onConfirm, onCancel}: Props) =>
  open ? (
    <View>
      <Pressable
        onPress={() => onConfirm?.(new Date(2000, 0, 1, 7, 30))}
        accessibilityLabel={confirmText}
      />
      <Pressable onPress={onCancel} accessibilityLabel={cancelText} />
    </View>
  ) : null

// oxlint-disable-next-line import/no-default-export -- stands in for the library's default export
export default DatePicker
