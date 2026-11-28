/** Android's Daily question time: a pill in the phone's 12/24-hour style that opens react-native-date-picker's dialog. */
import {fireEvent, render, screen} from '@testing-library/react-native'

const mockUses24hourClock = jest.fn(() => true)
jest.mock('expo-localization', () => ({
  getCalendars: () => [{uses24hourClock: mockUses24hourClock()}],
  getLocales: () => [{languageTag: 'en-US', languageCode: 'en'}],
}))

import {DailyTime} from '../components/daily-time.android'

const SIX_PM = new Date(2000, 0, 1, 18, 0)

describe('DailyTime on Android', () => {
  it.each([
    [true, '18:00'],
    [false, /^6:00\sPM$/],
  ])("shows the time in the phone's style (24-hour: %s)", async (uses24hourClock, shown) => {
    mockUses24hourClock.mockReturnValue(uses24hourClock)
    await render(<DailyTime value={SIX_PM} enabled onChange={() => {}} isDark={false} />)
    expect(screen.getByText(shown)).toBeTruthy()
  })

  it('opens the dialog from the pill; Cancel changes nothing, OK picks the time', async () => {
    mockUses24hourClock.mockReturnValue(true)
    const onChange = jest.fn()
    await render(<DailyTime value={SIX_PM} enabled onChange={onChange} isDark />)
    expect(screen.queryByLabelText('OK')).toBeNull()
    await fireEvent.press(screen.getByLabelText('Time: 18:00'))
    await fireEvent.press(screen.getByLabelText('Cancel'))
    expect(screen.queryByLabelText('OK')).toBeNull()
    expect(onChange).not.toHaveBeenCalled()
    await fireEvent.press(screen.getByLabelText('Time: 18:00'))
    await fireEvent.press(screen.getByLabelText('OK'))
    expect(onChange).toHaveBeenCalledWith(new Date(2000, 0, 1, 7, 30))
    expect(screen.queryByLabelText('OK')).toBeNull()
  })

  it('keeps the pill, disabled, while the daily question is off', async () => {
    const onChange = jest.fn()
    await render(<DailyTime value={SIX_PM} enabled={false} onChange={onChange} isDark={false} />)
    const pill = screen.getByLabelText('Time: 18:00')
    expect(pill.props.accessibilityState).toEqual({disabled: true})
    await fireEvent.press(pill)
    expect(screen.queryByLabelText('OK')).toBeNull()
  })
})
