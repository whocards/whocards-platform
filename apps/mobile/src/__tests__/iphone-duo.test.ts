import type * as IphoneDuo from '@/lib/iphone-duo'

const load = (hide: boolean, deviceName: string) => {
  jest.resetModules()
  jest.doMock('@/env', () => ({env: {EXPO_PUBLIC_HIDE_STATUS_BAR: hide}}))
  jest.doMock('expo-device', () => ({isDevice: false, modelName: null, deviceName}))
  return jest.requireActual<typeof IphoneDuo>('@/lib/iphone-duo')
}

describe('HIDE_STATUS_BAR', () => {
  it('hides the status bar in a capture build', () => {
    expect(load(true, 'WhoCards iPhone 14 Plus').HIDE_STATUS_BAR).toBe(true)
  })

  it("keeps the iPhone Duo's status column in a capture build", () => {
    expect(load(true, 'WhoCards iPhone Duo').HIDE_STATUS_BAR).toBe(false)
  })

  it('shows the status bar outside a capture build', () => {
    expect(load(false, 'WhoCards iPhone 14 Plus').HIDE_STATUS_BAR).toBe(false)
  })
})
