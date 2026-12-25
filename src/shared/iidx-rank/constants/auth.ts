import type { SocialProvider } from '@shared/constants/auth'

export const IIDX_SOCIAL_PROVIDERS = ['github', 'naver'] as const satisfies readonly SocialProvider[]

export const SOCIAL_SIGN_IN_ERROR = { MARK_PARAM: 'authError', MARK: 'social', CODE_PARAM: 'error', DESCRIPTION_PARAM: 'error_description' } as const

export type IidxSocialProvider = (typeof IIDX_SOCIAL_PROVIDERS)[number]
