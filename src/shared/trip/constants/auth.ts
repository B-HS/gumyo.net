import type { SocialProvider } from '@shared/constants/auth'

export const AUTH_COOKIE_PREFIX = 'trip'

export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 30
export const USERNAME_PATTERN = /^[a-z0-9_.]+$/

export const USER_ROLE_MAX_LENGTH = 32

export const TRIP_SOCIAL_PROVIDERS = ['github', 'naver'] as const satisfies readonly SocialProvider[]
export type TripSocialProvider = (typeof TRIP_SOCIAL_PROVIDERS)[number]
