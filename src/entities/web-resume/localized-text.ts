import type { LocalizedText } from '@entities/web-resume/web-resume.type'

export const localizedFrom = (value: string) => ({ ko: value, en: value, jp: value })

export const withLangValue = (text: LocalizedText, lang: keyof LocalizedText, value: string) => ({ ...text, [lang]: value })
