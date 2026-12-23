import type { Locale } from '@shared/i18n/locale'

export const SITE_URL = 'https://photo.hyns.dev'
export const REPOSITORY_URL = 'https://github.com/B-HS/scan-cropper'
export const SITE_NAME = 'Photo Scanner & Cropper'
export const AUTHOR_NAME = 'Hyunseok Byun'
export const AUTHOR_EMAIL = 'hs@gumyo.net'
export const SITE_UPDATED_AT = '2026-12-01'
export const APP_VERSION = '0.1.0'

export const OG_IMAGE_PATH = '/og/photo-scanner-og.png'
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

export const LOCALE_URL: Record<Locale, string> = {
    en: SITE_URL,
    ko: `${SITE_URL}/ko`,
    ja: `${SITE_URL}/ja`,
}

export const localePageUrl = (locale: Locale, path: string) => {
    if (path === '/') {
        return LOCALE_URL[locale]
    }

    return `${LOCALE_URL[locale]}${path}`
}

export const OG_LOCALE: Record<Locale, string> = {
    en: 'en_US',
    ko: 'ko_KR',
    ja: 'ja_JP',
}

export const SEO_KEYWORDS: Record<Locale, string[]> = {
    en: [
        'document scanner',
        'photo scanner',
        'perspective correction',
        'crop document photo',
        'scan document online',
        'PNG JPG scan',
        'offline document scanner',
    ],
    ko: ['문서 스캐너', '사진 스캔', '원근 보정', '문서 자르기', '온라인 스캔', 'PNG JPG 저장', '오프라인 스캐너'],
    ja: ['ドキュメントスキャナー', '写真スキャン', '遠近補正', '書類切り抜き', 'オンラインスキャン', 'PNG JPG 保存', 'オフラインスキャナー'],
}
