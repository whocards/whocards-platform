import {formatTime} from '@/components/settings-modal'

const mockCalendars = jest.fn()
jest.mock('expo-localization', () => ({
  ...jest.requireActual('expo-localization'),
  getCalendars: () => mockCalendars(),
}))

describe('Daily question time', () => {
  it('follows a 24-hour phone', () => {
    mockCalendars.mockReturnValue([{uses24hourClock: true}])
    expect(formatTime({hour: 18, minute: 5})).toBe('18:05')
    expect(formatTime({hour: 0, minute: 0})).toBe('00:00')
  })

  it('follows a 12-hour phone', () => {
    mockCalendars.mockReturnValue([{uses24hourClock: false}])
    expect(formatTime({hour: 18, minute: 5})).toBe('6:05 PM')
    expect(formatTime({hour: 0, minute: 30})).toBe('12:30 AM')
    expect(formatTime({hour: 12, minute: 0})).toBe('12:00 PM')
  })
})
