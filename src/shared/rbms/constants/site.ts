import type { SiteTheme } from '@shared/constants/site-theme'

export const RBMS_THEME = { storageKey: 'rbms-theme', defaultTheme: 'dark' } as const satisfies SiteTheme

export const RBMS_SIDEBAR_COOKIE_NAME = 'sidebar_state'

export const RBMS_SESSION_COOKIE_NAME = 'rbms.session'

/** Tells the hub the language of the page. The hub reads it before the `NEXT_LOCALE` cookie and `Accept-Language`. */
export const RBMS_LANGUAGE_HEADER = 'X-Site-Language'
