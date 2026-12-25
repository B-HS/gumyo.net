export const CONSOLE_SECTIONS = {
    admin: { name: '관리 화면', rootPath: '/admin', loginPath: '/admin/login' },
    manage: { name: '내 화면', rootPath: '/manage', loginPath: '/manage/login' },
} as const

export type ConsoleSection = keyof typeof CONSOLE_SECTIONS

export const POLICY_PATH = '/policy'

export const SIDEBAR_COOKIE_NAME = 'sidebar_state'
