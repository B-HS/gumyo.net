import type { SiteTheme } from '@shared/constants/site-theme'

export const RBMS_THEME = { storageKey: 'rbms-theme', defaultTheme: 'dark' } as const satisfies SiteTheme

export const RBMS_SIDEBAR_COOKIE_NAME = 'sidebar_state'

export const RBMS_SESSION_COOKIE_NAME = 'rbms.session'
