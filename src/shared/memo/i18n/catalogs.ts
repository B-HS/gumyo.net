import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import en from '@shared/memo/messages/en.json'
import ja from '@shared/memo/messages/ja.json'
import ko from '@shared/memo/messages/ko.json'

export const MEMO_CATALOGS = {
    ko: { ...ko, ui: COMMON_MESSAGES.ko },
    ja: { ...ja, ui: COMMON_MESSAGES.ja },
    en: { ...en, ui: COMMON_MESSAGES.en },
}
