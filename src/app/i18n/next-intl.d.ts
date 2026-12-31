import type { Locale } from '@shared/i18n/locale'
import type iidxRank from '@shared/iidx-rank/messages/ko.json'
import type mail from '@shared/mail/messages/ko.json'
import type memo from '@shared/memo/messages/ko.json'
import type common from '@shared/messages/common/ko.json'
import type articlePicker from '@shared/messages/article-picker/ko.json'
import type memoClip from '@shared/messages/memo-clip/ko.json'
import type portfolio from '@shared/portfolio/messages/ko.json'
import type rbms from '@shared/rbms/messages/ko.json'
import type scanCropper from '@shared/scan-cropper/messages/ko.json'
import type storage from '@shared/storage/messages/ko.json'
import type trip from '@shared/trip/messages/ko.json'

declare module 'next-intl' {
    interface AppConfig {
        Locale: Locale
        Messages: typeof iidxRank &
            typeof mail &
            typeof memo &
            typeof articlePicker &
            typeof memoClip &
            typeof portfolio &
            typeof rbms &
            typeof trip &
            typeof storage &
            typeof scanCropper & { ui: typeof common }
    }
}
