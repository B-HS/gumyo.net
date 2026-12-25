import type { SocialProvider } from '@shared/constants/auth'

export const WORKSPACE_PATH = '/storage'
export const MY_PAGE_PATH = '/mypage'
export const LOGIN_PATH = '/login'
export const FOLDER_PARAM = 'folder'
export const BARS_HEIGHT_VARIABLE = '--storage-bars-height'
export const LOCALE_COOKIE_NAME = 'storage-locale'
export const LOGIN_PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]
