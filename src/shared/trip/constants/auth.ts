import type { SocialProvider } from '@shared/constants/auth'

export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 30
export const USERNAME_PATTERN = /^[a-z0-9_.]+$/

export const TRIP_SOCIAL_PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]
