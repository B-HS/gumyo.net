export const LANG_OPTIONS = [
    { value: 'ko', label: '한국어' },
    { value: 'ja', label: '日本語' },
    { value: 'en', label: 'English' },
] as const

export type Lang = (typeof LANG_OPTIONS)[number]['value']

export const DEFAULT_LANG: Lang = 'ko'

export const PERIOD_OPTIONS = [
    { value: 'today', label: '오늘' },
    { value: '3d', label: '3일' },
    { value: '7d', label: '7일' },
] as const

export type Period = (typeof PERIOD_OPTIONS)[number]['value']

export const MAX_KEYWORD_LENGTH = 100

export const MAX_SOURCE_COUNT = 200
