import type { Locale } from '@shared/i18n/locale'

export const REPOSITORY_URL = 'https://github.com/B-HS/gumyo.net'
export const AUTHOR_EMAIL = 'hs@gumyo.net'
export const SITE_UPDATED_AT = '2026-12-01'
export const APP_VERSION = '0.1.0'
export const SITE_SHORT_NAME = 'Photo Scanner'
export const WARM_THEME_COLOR = '#f5f2eb'

export const SHARE_IMAGE = { url: '/og/photo-scanner-og.png', width: 1200, height: 630, type: 'image/png' } as const

export const SEO_KEYWORDS = {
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
} satisfies Record<Locale, string[]>
