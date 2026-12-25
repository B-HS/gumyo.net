export const LOCALES = ['ko', 'ja', 'en'] as const

export type Locale = (typeof LOCALES)[number]

export const OPEN_GRAPH_LOCALE = { ko: 'ko_KR', ja: 'ja_JP', en: 'en_US' } as const satisfies Record<Locale, string>

export const LOCALE_REQUEST_HEADER = 'x-locale'
