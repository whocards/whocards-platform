import {fireEvent, render, screen} from '@testing-library/react-native'

import {DailyTimeWheel, fromTwelve, toTwelve} from '@/components/daily-time-wheel'

describe('Daily question time wheels', () => {
  it.each([
    [0, 12, 0],
    [9, 9, 0],
    [12, 12, 12],
    [18, 6, 12],
    [23, 11, 12],
  ])('shows %i:00 as %i with period %i, and back', (hour, twelve, period) => {
    expect(toTwelve(hour)).toEqual({hour: twelve, period})
    expect(fromTwelve(twelve, period)).toBe(hour)
  })

  it('has no buttons of its own; a tap outside closes it without changing the time', async () => {
    const onChange = jest.fn()
    const onClose = jest.fn()
    await render(
      <DailyTimeWheel
        hour={18}
        minute={5}
        uses24Hour={false}
        isDark={false}
        onChange={onChange}
        onClose={onClose}
      />
    )
    expect(screen.queryByText('Done')).toBeNull()
    await fireEvent.press(screen.getByLabelText('close'))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })
})
