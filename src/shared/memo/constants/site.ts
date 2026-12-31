import type { SocialProvider } from '@shared/constants/auth'

export const APP_PATH = '/app'
/** Where other apps share something to. What comes along stays in the browser: the service worker asks the server without it. */
export const QUICK_NOTE_PATH = '/app/quick'
export const SETTINGS_PATH = '/app/settings'
export const WEBHOOKS_PATH = `${SETTINGS_PATH}/webhooks`
/** The token of the invite stands behind the `#`. */
export const INVITE_PATH = '/app/invite'
/** Stands before the id of a memo in a link to it. */
export const PAGE_PATH = '/app/p/'
/** Where the markdown of memos and comments points for a file. */
export const FILE_PATH = '/app/f/'
/** Stands before the id of somebody who is mentioned. Nothing opens there. */
export const USER_PATH = '/app/u/'
/** A button in a text. Nothing opens there. */
export const BUTTON_PATH = '/app/b/'
export const ASK_PATH = '/app/ask'
/** Opens the box of what the user was told of, over the first screen. */
export const INBOX_PATH = '/app/inbox'
export const HOME_PATH = '/app/home'
export const LIBRARY_PATH = '/app/library'
export const LOGIN_PATH = '/login'
/** Where the apps for macOS and iOS sign in. */
export const APP_LOGIN_PATH = '/login/app'
/** Opens those apps with the code that they turn into a session. */
export const APP_LOGIN_CALLBACK = 'gumyomemo://login'
export const LOCALE_COOKIE_NAME = 'memo-locale'
export const SIDEBAR_COOKIE_NAME = 'memo-sidebar'
export const LOGIN_PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]

/** Longest title that the hub takes. */
export const TITLE_MAX_LENGTH = 1000
/** Longest name of a version that the hub takes. */
export const VERSION_NAME_MAX_LENGTH = 100
/** Longest name of a file that the hub takes. */
export const FILE_NAME_MAX_LENGTH = 255
/** Longest question that the hub takes. */
export const QUESTION_MAX_LENGTH = 4000
/** Longest message with which the user asks to be let into a page. */
export const REQUEST_MESSAGE_MAX_LENGTH = 500
/** Longest comment that the hub takes. */
export const COMMENT_MAX_LENGTH = 10_000
/** Longest name of a conversation that the hub takes. */
export const ASK_TITLE_MAX_LENGTH = 255
