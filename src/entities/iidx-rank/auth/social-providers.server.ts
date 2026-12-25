import 'server-only'
import { IIDX_SOCIAL_PROVIDERS } from '@shared/iidx-rank/constants/auth'
import { getEnv } from '@shared/iidx-rank/server/env'
import { pickSocialCredentials } from '@shared/server/pick-social-credentials'

export const getSocialProviderCredentials = () => {
    const { GITHUB_CLIENT_ID, GITHUB_SECRET_KEY, NAVER_CLIENT_ID, NAVER_SECRET_KEY } = getEnv()

    return pickSocialCredentials({
        github: { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_SECRET_KEY },
        naver: { clientId: NAVER_CLIENT_ID, clientSecret: NAVER_SECRET_KEY },
    })
}

export const getEnabledSocialProviders = () => {
    const credentials = getSocialProviderCredentials()
    return IIDX_SOCIAL_PROVIDERS.filter((provider) => credentials[provider] !== undefined)
}
