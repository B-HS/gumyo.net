const LOCALES = ['ko', 'en', 'ja'] as const

export type ClipperLocale = (typeof LOCALES)[number]

/** The language of the clipper for the one that the browser speaks. */
export const pickClipperLocale = (language: string): ClipperLocale => LOCALES.find((locale) => language.toLowerCase().startsWith(locale)) ?? 'en'
