import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import { en } from './locales/en'
import { pl } from './locales/pl'
import { uk } from './locales/uk'

export const resources = { en, uk, pl } as const

// Detection order: the user's explicit choice (persisted in localStorage by the
// detector) wins over the browser language; `en` is the complete fallback.
void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  })

export { i18n }
