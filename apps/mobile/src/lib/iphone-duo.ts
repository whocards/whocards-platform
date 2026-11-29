import * as Device from 'expo-device'

// shortcut: a simulator reports no model, so a Duo simulator is known by its name; drop that half once expo-device maps simulator models.
export const IS_IPHONE_DUO =
  Device.modelName === 'iPhone Duo' || (!Device.isDevice && /Duo/.test(Device.deviceName ?? ''))
