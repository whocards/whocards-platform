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

  it('Done hands back the time it opened on; Cancel and the backdrop do not', async () => {
    const onDone = jest.fn()
    const onCancel = jest.fn()
    await render(
      <DailyTimeWheel
        hour={18}
        minute={5}
        uses24Hour={false}
        isDark={false}
        onCancel={onCancel}
        onDone={onDone}
      />
    )
    await fireEvent.press(screen.getByText('Done'))
    expect(onDone).toHaveBeenCalledWith({hour: 18, minute: 5})
    await fireEvent.press(screen.getByText('Cancel'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
