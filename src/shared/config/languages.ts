// The languages the UI ships in. Each is named in itself, so a reader finds
// theirs whatever the current one is.
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'uk', name: 'Українська' },
  { code: 'pl', name: 'Polski' },
] as const

export type LanguageCode = (typeof LANGUAGES)[number]['code']
