import type { SiteTheme } from '@shared/constants/site-theme'

export const IIDX_RANK_THEME = { storageKey: 'iidx-rank-theme', defaultTheme: 'dark' } as const satisfies SiteTheme

export const IIDX_SESSION_COOKIE_NAME = 'iidx.session'
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE'
export const SIDEBAR_COOKIE_NAME = 'sidebar_state'
export const ANONYMOUS_PREFERENCES_COOKIE_NAME = 'iidx-anonymous-display'
export const ANONYMOUS_PREFERENCES_STORAGE_KEY = 'iidx:anonymous-display:v1'
export const CHECKER_TOUCH_HINT_STORAGE_KEY = 'iidx:checker-touch-hint:v1'
export const DASHBOARD_COMMENTS_SEEN_STORAGE_KEY_PREFIX = 'iidx:dashboard-comments-seen:v1:'

export const PRIVACY_PATHNAME = '/privacy'
export const PRIVACY_EFFECTIVE_DATE = '2026-12-26'
export const CONTACT_EMAIL = 'gumyoincirno@gmail.com'
export const SITE_ISSUES_URL = 'https://github.com/B-HS/gumyo.net/issues'
export const EXTENSION_ISSUES_URL = 'https://github.com/B-HS/iidx-rank-data-parser/issues'
export const EXTENSION_STORE_URL = 'https://chromewebstore.google.com/detail/iidx-data-parser/ihhbemlpcommigeghkpfahgncipbikmk'
