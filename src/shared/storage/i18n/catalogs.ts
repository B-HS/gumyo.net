import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import en from '@shared/storage/messages/en.json'
import ja from '@shared/storage/messages/ja.json'
import ko from '@shared/storage/messages/ko.json'

export const STORAGE_CATALOGS = {
    ko: { ...ko, ui: COMMON_MESSAGES.ko },
    ja: { ...ja, ui: COMMON_MESSAGES.ja },
    en: { ...en, ui: COMMON_MESSAGES.en },
}
