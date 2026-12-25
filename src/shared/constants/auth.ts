export const USER_ROLE = { ADMIN: 'admin', USER: 'user' } as const

export const SOCIAL_PROVIDERS = ['github', 'google', 'naver'] as const

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
