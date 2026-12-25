import type { Locale } from '@shared/i18n/locale'

export const RESUME_LOCALE_BY_LANG = { ko: 'ko', en: 'en', jp: 'ja' } as const satisfies Record<string, Locale>

type ResumeLang = keyof typeof RESUME_LOCALE_BY_LANG

export const isResumeLang = (value: unknown): value is ResumeLang => typeof value === 'string' && Object.hasOwn(RESUME_LOCALE_BY_LANG, value)
