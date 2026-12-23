import type { TranslationKey } from '@shared/i18n/messages/en'

export type TranslationParams = Record<string, string | number>
export type Translator = (key: TranslationKey, params?: TranslationParams) => string

const PLACEHOLDER_PATTERN = /\{(\w+)\}/g

export const translate = (messages: Record<TranslationKey, string>, key: TranslationKey, params?: TranslationParams) =>
    messages[key].replace(PLACEHOLDER_PATTERN, (placeholder, name: string) => {
        const value = params?.[name]
        return value === undefined ? placeholder : String(value)
    })
