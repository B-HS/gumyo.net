export const HOME_PATH = '/'
export const GUIDE_PATH = '/guide'
export const LOGIN_PATH = '/login'
export const SIGNUP_PATH = '/signup'
export const CONNECT_PATH = '/connect'
export const FOLDERS_PATH = '/folders'
export const SETTINGS_PATH = '/settings'
export const ADMIN_BUILDS_PATH = '/admin/builds'
export const TABLES_PATH = '/tables'
export const SEARCH_PATH = '/search'
export const LEADERBOARDS_PATH = '/leaderboards'
export const ADMIN_AI_PATH = '/admin/ai'

export const PROTECTED_PATHS = [SETTINGS_PATH, '/admin', FOLDERS_PATH, '/ai'] as const

export const SETTINGS_TAB_PARAM = 'tab'
export const AI_SETTINGS_PATH = `${SETTINGS_PATH}?${SETTINGS_TAB_PARAM}=ai`
export const DAN_SETTINGS_PATH = `${SETTINGS_PATH}?${SETTINGS_TAB_PARAM}=dans`

export const getPlayerPath = (loginId: string) => `/players/${encodeURIComponent(loginId)}`

/** `hash` is an md5 or a sha256. Link with the sha256, which is the canonical address. */
export const getChartPath = (hash: string) => `/charts/${encodeURIComponent(hash)}`

export const getCoursePath = (courseHash: string) => `/courses/${encodeURIComponent(courseHash)}`

export const getTablePath = (tableId: string) => `${TABLES_PATH}/${encodeURIComponent(tableId)}`

export const getReplayPath = (replayId: string) => `/replays/${encodeURIComponent(replayId)}`

export const getFolderPath = (folderId: string) => `${FOLDERS_PATH}/${encodeURIComponent(folderId)}`
