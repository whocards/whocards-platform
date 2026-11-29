import * as Device from 'expo-device'

import {env} from '@/env'

// shortcut: a simulator reports no model, so a Duo simulator is known by its name; drop that half once expo-device maps simulator models.
export const IS_IPHONE_DUO =
  Device.modelName === 'iPhone Duo' || (!Device.isDevice && /Duo/.test(Device.deviceName ?? ''))

// A capture build keeps the Duo's status column: its store frames look empty without it.
export const HIDE_STATUS_BAR = env.EXPO_PUBLIC_HIDE_STATUS_BAR && !IS_IPHONE_DUO
