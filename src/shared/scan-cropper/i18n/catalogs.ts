import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import en from '@shared/scan-cropper/messages/en.json'
import ja from '@shared/scan-cropper/messages/ja.json'
import ko from '@shared/scan-cropper/messages/ko.json'

export const SCAN_CROPPER_CATALOGS = {
    ko: { ...ko, ui: COMMON_MESSAGES.ko },
    ja: { ...ja, ui: COMMON_MESSAGES.ja },
    en: { ...en, ui: COMMON_MESSAGES.en },
}
