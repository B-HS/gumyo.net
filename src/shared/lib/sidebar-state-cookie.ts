import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'

const SIDEBAR_STATE = { COLLAPSED: 'collapsed', EXPANDED: 'expanded' } as const
const SIDEBAR_STATE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60

export const isSidebarCollapsed = (cookieValue: string | undefined) => cookieValue === SIDEBAR_STATE.COLLAPSED

export const writeSidebarState = (cookieName: string, isCollapsed: boolean) =>
    writeBrowserCookie(cookieName, isCollapsed ? SIDEBAR_STATE.COLLAPSED : SIDEBAR_STATE.EXPANDED, SIDEBAR_STATE_MAX_AGE_SECONDS)
