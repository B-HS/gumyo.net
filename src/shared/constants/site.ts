import type { Locale } from '@shared/i18n/locale'

type SiteConfig = {
    name: string
    origin: string
    envPrefix: string
    originOverride: 'always' | 'development' | null
    defaultLocale: Locale
    localePathPrefix: Partial<Record<Locale, string>>
}

export const SITES = {
    'badge': {
        name: 'Badge',
        origin: 'https://badge.hyns.dev',
        envPrefix: 'BADGE_',
        originOverride: null,
        defaultLocale: 'en',
        localePathPrefix: {},
    },
    'blog': {
        name: 'Hyunseok Blog',
        origin: 'https://blog.gumyo.net',
        envPrefix: 'BLOG_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'calendar': {
        name: 'BCalendar',
        origin: 'https://calendar.gumyo.net',
        envPrefix: 'CALENDAR_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'gumyo': {
        name: 'gumyo.net',
        origin: 'https://gumyo.net',
        envPrefix: 'GUMYO_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'iidx-rank': {
        name: 'IIDX Rank',
        origin: 'https://iidx.hyns.dev',
        envPrefix: 'IIDX_',
        originOverride: null,
        defaultLocale: 'ko',
        localePathPrefix: { ko: '', ja: '/ja', en: '/en' },
    },
    'keyboard-studio': {
        name: 'Keyboard Studio',
        origin: 'https://keyboard.gumyo.net',
        envPrefix: 'KEYBOARD_',
        originOverride: null,
        defaultLocale: 'en',
        localePathPrefix: {},
    },
    'luck': {
        name: '로또 6/45',
        origin: 'https://luck.gumyo.net',
        envPrefix: 'LUCK_',
        originOverride: null,
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'mail': {
        name: 'Mail',
        origin: 'https://mail.gumyo.net',
        envPrefix: 'MAIL_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: { ko: '/ko', en: '/en' },
    },
    'memo': {
        name: 'Memo',
        origin: 'https://memo.gumyo.net',
        envPrefix: 'MEMO_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'portfolio': {
        name: 'Hyunseok Byun · Portfolio',
        origin: 'https://pf.hyns.dev',
        envPrefix: 'PORTFOLIO_',
        originOverride: null,
        defaultLocale: 'ko',
        localePathPrefix: { ko: '/ko', ja: '/ja' },
    },
    'rbms': {
        name: 'R-BMS',
        origin: 'https://bms.hyuns.uk',
        envPrefix: 'RBMS_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: { ko: '', ja: '/ja', en: '/en' },
    },
    'resume': {
        name: 'Hyunseok Byun Resume',
        origin: 'https://resume.gumyo.net',
        envPrefix: 'RESUME_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: { ko: '/ko', ja: '/jp', en: '/en' },
    },
    'rirekisyo': {
        name: '履歴書ジェネレーター',
        origin: 'https://rirekisyo.gumyo.net',
        envPrefix: 'RIREKISYO_',
        originOverride: 'always',
        defaultLocale: 'ja',
        localePathPrefix: {},
    },
    'scan-cropper': {
        name: 'Photo Scanner & Cropper',
        origin: 'https://photo.hyns.dev',
        envPrefix: 'SCAN_',
        originOverride: null,
        defaultLocale: 'en',
        localePathPrefix: { ko: '/ko', ja: '/ja', en: '' },
    },
    'storage': {
        name: 'Storage',
        origin: 'https://storage.gumyo.net',
        envPrefix: 'STORAGE_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'trender': {
        name: 'Trender',
        origin: 'https://trend.gumyo.net',
        envPrefix: 'TRENDER_',
        originOverride: 'always',
        defaultLocale: 'ko',
        localePathPrefix: {},
    },
    'trip': {
        name: 'Trip',
        origin: 'https://trip.gumyo.net',
        envPrefix: 'TRIP_',
        originOverride: 'development',
        defaultLocale: 'ko',
        localePathPrefix: { ko: '', ja: '/ja', en: '/en' },
    },
} as const satisfies Record<string, SiteConfig>

export type SiteId = keyof typeof SITES

export const isSiteId = (value: unknown): value is SiteId => typeof value === 'string' && Object.hasOwn(SITES, value)

export const SITE_IDS = Object.keys(SITES).filter(isSiteId)

export const getSiteConfig = (site: SiteId): SiteConfig => SITES[site]

export const OWNER = { name: 'Hyunseok Byun', url: SITES.blog.origin } as const

export const SITE_REQUEST_HEADER = 'x-site'

export const REQUEST_PATH_HEADER = 'x-request-path'

export const NONCE_REQUEST_HEADER = 'x-nonce'

export const SITES_ROOT = '/sites'

const SITE_ROUTE = new RegExp(`^${SITES_ROOT}/([^/]+)(/.*)?$`)

export const getSiteRoot = (site: SiteId) => `${SITES_ROOT}/${site}`

const stripHiddenLocale = (site: SiteId, path: string) => {
    const { defaultLocale, localePathPrefix } = getSiteConfig(site)
    if (localePathPrefix[defaultLocale] !== '') return path

    const localeSegment = `/${defaultLocale}`
    if (path === localeSegment) return '/'
    return path.startsWith(`${localeSegment}/`) ? path.slice(localeSegment.length) : path
}

export const toPublicPathname = (pathname: string) => {
    const [, site, path = '/'] = SITE_ROUTE.exec(pathname) ?? []
    return isSiteId(site) ? stripHiddenLocale(site, path) : pathname
}
