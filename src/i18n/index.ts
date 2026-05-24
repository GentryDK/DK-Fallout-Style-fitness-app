import { createI18n } from 'vue-i18n'
import { messages } from './messages'

export const LOCALE_STORAGE_KEY = 'pipboy_locale_v1'
export const DEFAULT_LOCALE = 'zh'

export type AppLocale = 'zh' | 'en'

function getSavedLocale(): AppLocale {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (raw === 'zh' || raw === 'en') return raw
  } catch {
    // ignore localStorage failures
  }
  return DEFAULT_LOCALE
}

export const i18n = createI18n({
  legacy: false,
  locale: getSavedLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages
})

export function setLocale(locale: AppLocale) {
  i18n.global.locale.value = locale
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // ignore localStorage failures
  }
}
