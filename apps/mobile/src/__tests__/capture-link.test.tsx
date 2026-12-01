/** Capture links: a play link's frame state, applied only in a store-screenshot or e2e test build. */
import React from 'react'
import {act, render} from '@testing-library/react-native'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
const mockEnv = {
  EXPO_PUBLIC_HIDE_STATUS_BAR: true,
  EXPO_PUBLIC_TEST_BUILD: false,
  EXPO_PUBLIC_WEB_URL: 'https://whocards.cc',
}
jest.mock('@/env', () => ({
  get env() {
    return mockEnv
  },
}))
let mockParams: Record<string, string> = {}
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({back: jest.fn(), push: jest.fn()}),
}))
const mockPlayerProps = jest.fn()
jest.mock('@/components/unified-player', () => ({
  UnifiedPlayer: (props: unknown) => {
    mockPlayerProps(props)
    return null
  },
}))

import AsyncStorage from '@react-native-async-storage/async-storage'

import PlayScreen from '../app/play/[deck]'
import {getColorScheme, setColorScheme} from '../lib/color-scheme'
import {getUiLanguage, setUiLanguage} from '../lib/i18n'
import {getStoredSecondaryLanguages} from '../lib/language-store'
import {getStoredTabletopMode} from '../lib/tabletop-store'
import {getStoredTheme} from '../lib/theme-store'

const FRAME = {deck: 'library', q: '1', lang: 'he', second: 'en', theme: 'dark', tabletop: '1'}

const open = async (params: Record<string, string>) => {
  mockParams = params
  await render(<PlayScreen />)
  await act(async () => {})
}
const player = () => mockPlayerProps.mock.lastCall?.[0]

beforeEach(async () => {
  mockEnv.EXPO_PUBLIC_HIDE_STATUS_BAR = true
  mockEnv.EXPO_PUBLIC_TEST_BUILD = false
  mockPlayerProps.mockClear()
  await AsyncStorage.clear()
  setUiLanguage('en')
  setColorScheme('light')
})

it('a capture link stores its Language, Second language, Theme and Tabletop before the player shows', async () => {
  await open({...FRAME, view: 'card', sheet: 'share-ask', bar: '1'})

  expect(getUiLanguage()).toBe('he')
  expect(getColorScheme()).toBe('dark')
  expect(await AsyncStorage.getItem('whocards-language:library')).toBe('he')
  expect(await AsyncStorage.getItem('whocards-language-secondary:library')).toBe('["en"]')
  expect(await AsyncStorage.getItem('whocards-theme')).toBe('dark')
  expect(await AsyncStorage.getItem('whocards-tabletop-mode')).toBe('true')
  // The player mounts once, already in the frame's state.
  expect(mockPlayerProps).toHaveBeenCalledTimes(1)
  expect(player()).toMatchObject({
    startId: '1',
    startLanguage: 'he',
    capture: {sheet: 'share-ask', bar: true},
  })
})

it('second=none and tabletop=0 clear what an earlier frame set', async () => {
  await open(FRAME)
  await open({deck: 'library', q: '12', second: 'none', theme: 'light', tabletop: '0'})

  expect(await getStoredSecondaryLanguages('library')).toEqual([])
  expect(await getStoredTabletopMode()).toBe(false)
  expect(await getStoredTheme()).toBe('light')
  expect(getColorScheme()).toBe('light')
})

it('a normal build ignores every capture parameter', async () => {
  mockEnv.EXPO_PUBLIC_HIDE_STATUS_BAR = false
  await open({...FRAME, sheet: 'share', bar: '1'})

  expect(getUiLanguage()).toBe('en')
  expect(getColorScheme()).toBe('light')
  expect(await AsyncStorage.getAllKeys()).toEqual([])
  // The link's lang still picks the Question's Language, as it always has.
  expect(player()).toMatchObject({startId: '1', startLanguage: 'he', capture: {bar: false}})
  expect(player().capture.sheet).toBeUndefined()
})

it('a test build takes the link state and pins the toolbar, without a bar parameter', async () => {
  mockEnv.EXPO_PUBLIC_HIDE_STATUS_BAR = false
  mockEnv.EXPO_PUBLIC_TEST_BUILD = true
  await open(FRAME)

  expect(getUiLanguage()).toBe('he')
  expect(await getStoredTheme()).toBe('dark')
  expect(player().capture).toEqual({sheet: undefined, bar: true})
})

it('unknown values are ignored', async () => {
  await open({
    deck: 'library',
    q: '1',
    lang: 'xx',
    second: 'klingon',
    theme: 'neon',
    tabletop: 'yes',
    sheet: 'print',
    bar: 'true',
  })

  expect(getUiLanguage()).toBe('en')
  expect(getColorScheme()).toBe('light')
  expect(await AsyncStorage.getAllKeys()).toEqual([])
  expect(player().capture).toEqual({sheet: undefined, bar: false})
})
