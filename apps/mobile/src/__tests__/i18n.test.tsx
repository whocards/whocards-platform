import React from 'react'
import {Text} from 'react-native'
import {act, render, screen} from '@testing-library/react-native'

import en from '../i18n/en.json'
import {NATIVE_LANGUAGE_NAMES, setUiLanguage, translate, useT} from '../lib/i18n'

const CODES = Object.keys(NATIVE_LANGUAGE_NAMES)
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).toSorted()

const Probe = () => {
  const t = useT()
  return <Text>{t('settings.language')}</Text>
}

describe('i18n — the app speaks the Language', () => {
  afterEach(() => setUiLanguage('en'))

  it.each(CODES)('%s has every key, with the same placeholders as English', (code) => {
    const catalog: unknown = require(`../i18n/${code}.json`)
    const entries = new Map(Object.entries(catalog ?? {}))
    for (const [key, english] of Object.entries(en)) {
      const text = entries.get(key)
      expect([code, key, typeof text]).toEqual([code, key, 'string'])
      expect([code, key, placeholders(String(text))]).toEqual([code, key, placeholders(english)])
    }
  })

  it('fills placeholders and falls back to English for an unknown language', () => {
    expect(translate('home.count', {cards: 66, languages: 14})).toBe('66 cards · 14 languages')
    expect(translate('home.play', undefined, 'xx')).toBe('Play')
  })

  it.each([
    ['pl', 1, '1 karta · 1 język'],
    ['pl', 2, '2 karty · 2 języki'],
    ['pl', 5, '5 kart · 5 języków'],
    ['pl', 12, '12 kart · 12 języków'],
    ['pl', 22, '22 karty · 22 języki'],
    ['pl', 66, '66 kart · 66 języków'],
    ['pl', 101, '101 kart · 101 języków'],
    ['pl', 112, '112 kart · 112 języków'],
    ['ro', 1, '1 carte · 1 limbă'],
    ['ro', 2, '2 cărți · 2 limbi'],
    ['ro', 5, '5 cărți · 5 limbi'],
    ['ro', 12, '12 cărți · 12 limbi'],
    ['ro', 22, '22 de cărți · 22 de limbi'],
    ['ro', 66, '66 de cărți · 66 de limbi'],
    ['ro', 101, '101 cărți · 101 limbi'],
    ['ro', 112, '112 cărți · 112 limbi'],
    ['sr', 1, '1 карта · 1 језик'],
    ['sr', 2, '2 карте · 2 језика'],
    ['sr', 5, '5 карата · 5 језика'],
    ['sr', 12, '12 карата · 12 језика'],
    ['sr', 22, '22 карте · 22 језика'],
    ['sr', 66, '66 карата · 66 језика'],
    ['sr', 101, '101 карта · 101 језик'],
    ['sr', 112, '112 карата · 112 језика'],
  ])('%s plural forms for %i', (language, n, text) => {
    expect(translate('home.count', {cards: n, languages: n}, language)).toBe(text)
  })

  it('pluralises cards and languages independently', () => {
    expect(translate('home.count', {cards: 66, languages: 14}, 'pl')).toBe('66 kart · 14 języków')
    expect(translate('home.count', {cards: 37, languages: 1}, 'sr')).toBe('37 карата · 1 језик')
    expect(translate('home.count', {cards: 163, languages: 2}, 'ro')).toBe('163 de cărți · 2 limbi')
  })

  it('re-renders words when the Language changes', async () => {
    await render(<Probe />)
    expect(screen.getByText('Language')).toBeTruthy()
    await act(async () => setUiLanguage('de'))
    expect(screen.queryByText('Language')).toBeNull()
    expect(screen.getByText(translate('settings.language', undefined, 'de'))).toBeTruthy()
  })
})
