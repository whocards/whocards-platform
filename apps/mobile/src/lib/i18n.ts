import {useCallback, useSyncExternalStore} from 'react'
import {DEFAULT_DECK_SLUG, getDeck} from '@whocards/decks'

import da from '@/i18n/da.json'
import de from '@/i18n/de.json'
import en from '@/i18n/en.json'
import es from '@/i18n/es.json'
import fr from '@/i18n/fr.json'
import he from '@/i18n/he.json'
import hu from '@/i18n/hu.json'
import jp from '@/i18n/jp.json'
import pl from '@/i18n/pl.json'
import ptBr from '@/i18n/pt-br.json'
import pt from '@/i18n/pt.json'
import ro from '@/i18n/ro.json'
import sr from '@/i18n/sr.json'
import zh from '@/i18n/zh.json'

import {deviceLanguage} from './device-language'

/**
 * The app's own words in the player's Language (the Questions carry their own translations).
 * English is the source; a missing key in another catalog falls back to it.
 */
export type MessageKey = keyof typeof en
// Also holds plural forms, `<key>.<var>.<category>`, which English doesn't have.
type Catalog = Partial<Record<string, string>>

const CATALOGS: Record<string, Catalog> = {
  da,
  de,
  en,
  es,
  fr,
  he,
  hu,
  jp,
  pl,
  pt,
  'pt-br': ptBr,
  ro,
  sr,
  zh,
}

export {NATIVE_LANGUAGE_NAMES} from './language-names'

// Hermes has no Intl.PluralRules; CLDR rules for the catalogs that carry plural forms.
const PLURAL_RULES: Record<string, (n: number) => string> = {
  pl: (n) =>
    n === 1 ? 'one' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'few' : 'many',
  ro: (n) => (n === 1 ? 'one' : n === 0 || (n % 100 >= 1 && n % 100 <= 19) ? 'few' : 'other'),
  sr: (n) =>
    n % 10 === 1 && n % 100 !== 11
      ? 'one'
      : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
        ? 'few'
        : 'other',
}

let current = deviceLanguage(getDeck(DEFAULT_DECK_SLUG)?.languages ?? Object.keys(CATALOGS))
const listeners = new Set<() => void>()

/** Switches the app's words to `language` (the Language setting, or a stored one at launch). */
export const setUiLanguage = (language: string) => {
  if (language === current || !CATALOGS[language]) return
  current = language
  for (const listener of listeners) listener()
}

export const getUiLanguage = () => current

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const translate = (
  key: MessageKey,
  vars?: Record<string, string | number>,
  language = current
): string => {
  const catalog = CATALOGS[language]
  const template = catalog?.[key] ?? en[key]
  return vars
    ? template.replace(/\{(\w+)\}/g, (match, name) => {
        const value = vars[name]
        if (value === undefined) return match
        const category = typeof value === 'number' ? PLURAL_RULES[language]?.(value) : undefined
        const form = category && catalog?.[`${key}.${name}.${category}`]
        return form ? form.replace(match, String(value)) : String(value)
      })
    : template
}

/** The current UI language, re-rendering when it changes. */
export const useUiLanguage = () => useSyncExternalStore(subscribe, getUiLanguage, getUiLanguage)

/** `t(key, vars)` in the current UI language, re-rendering when it changes. */
export const useT = () => {
  const language = useUiLanguage()
  return useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(key, vars, language),
    [language]
  )
}
