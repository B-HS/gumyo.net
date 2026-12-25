import type { useTranslations } from 'next-intl'

export const MESSAGE_KEY_PREFIXES = ['validation.', 'error.', 'auth.errors.', 'community.toast.', 'profile.toast.'] as const

type RootTranslator = ReturnType<typeof useTranslations<never>>

export type MessageKey = Extract<Parameters<RootTranslator>[0], `${(typeof MESSAGE_KEY_PREFIXES)[number]}${string}`>

export const isMessageKey = (value: string): value is MessageKey => MESSAGE_KEY_PREFIXES.some((prefix) => value.startsWith(prefix))

export const translateMessage = (t: RootTranslator, message: string) => (isMessageKey(message) ? t(message) : message)
