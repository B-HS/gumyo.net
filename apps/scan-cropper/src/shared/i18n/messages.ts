import type { Locale } from '@shared/i18n/locale'
import { en, type TranslationKey } from '@shared/i18n/messages/en'
import { ja } from '@shared/i18n/messages/ja'
import { ko } from '@shared/i18n/messages/ko'

export const MESSAGES: Record<Locale, Record<TranslationKey, string>> = {
    en,
    ko,
    ja,
}
