import type { SocialProvider } from '@shared/constants/auth'

export const IIDX_SOCIAL_PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]

export type IidxSocialProvider = (typeof IIDX_SOCIAL_PROVIDERS)[number]

/** The page where a user of the hub links an account or begins one. The hub sends them there. */
export const CONNECT_PATHNAME = '/connect'

/** The hub adds the reason to the address when it brings back somebody who is not signed in. */
export const SIGN_IN_ERROR_PARAM = 'error'
