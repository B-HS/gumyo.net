import type { Locale } from '@shared/i18n/locale'

export const RESUME_LOCALE_BY_LANG = { ko: 'ko', en: 'en', jp: 'ja' } as const satisfies Record<string, Locale>

export type ResumeLang = keyof typeof RESUME_LOCALE_BY_LANG

export const RESUME_LANGS = ['ko', 'jp', 'en'] as const satisfies readonly ResumeLang[]

export const isResumeLang = (value: unknown): value is ResumeLang => typeof value === 'string' && Object.hasOwn(RESUME_LOCALE_BY_LANG, value)
