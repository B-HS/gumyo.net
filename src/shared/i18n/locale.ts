export const LOCALES = ['ko', 'ja', 'en'] as const

export type Locale = (typeof LOCALES)[number]

export const LOCALE_NAME = { ko: '한국어', ja: '日本語', en: 'English' } as const satisfies Record<Locale, string>

export const LOCALE_OPTIONS = LOCALES.map((locale) => ({ value: locale, label: LOCALE_NAME[locale], lang: locale }))

export const OPEN_GRAPH_LOCALE = { ko: 'ko_KR', ja: 'ja_JP', en: 'en_US' } as const satisfies Record<Locale, string>

export const LOCALE_REQUEST_HEADER = 'x-locale'

export const LOCALE_COOKIE_MAX_AGE_SECONDS = 31_536_000
