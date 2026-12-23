import type { Locale } from './locale'
import { en, type TranslationKey } from './messages/en'
import { ja } from './messages/ja'
import { ko } from './messages/ko'

export const MESSAGES: Record<Locale, Record<TranslationKey, string>> = {
    en,
    ko,
    ja,
}
