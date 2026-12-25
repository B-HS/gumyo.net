import 'server-only'
import { isEmailVerificationEnabled } from '@entities/trip/auth/email-verification'
import { pickSocialCredentials } from '@shared/server/pick-social-credentials'
import { TRIP_SOCIAL_PROVIDERS } from '@shared/trip/constants/auth'
import type { Env } from '@shared/trip/server/env'

type SocialEnv = Pick<Env, 'GITHUB_CLIENT_ID' | 'GITHUB_CLIENT_SECRET' | 'NAVER_CLIENT_ID' | 'NAVER_CLIENT_SECRET'>

type AuthCapabilityEnv = SocialEnv & Parameters<typeof isEmailVerificationEnabled>[0]

export const getSocialCredentials = ({ GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, NAVER_CLIENT_ID, NAVER_CLIENT_SECRET }: SocialEnv) =>
    pickSocialCredentials({
        github: { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET },
        naver: { clientId: NAVER_CLIENT_ID, clientSecret: NAVER_CLIENT_SECRET },
    })

export const getAuthCapabilities = (env: AuthCapabilityEnv) => {
    const credentials = getSocialCredentials(env)
    return {
        socialProviders: TRIP_SOCIAL_PROVIDERS.filter((provider) => credentials[provider] !== undefined),
        emailVerification: isEmailVerificationEnabled(env),
    }
}
