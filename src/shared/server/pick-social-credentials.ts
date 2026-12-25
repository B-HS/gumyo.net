import 'server-only'
import { SOCIAL_PROVIDERS, type SocialProvider } from '@shared/constants/auth'

type SocialCredentials = { clientId: string; clientSecret: string }

export const pickSocialCredentials = (
    pairs: Partial<Record<SocialProvider, Partial<SocialCredentials>>>,
): Partial<Record<SocialProvider, SocialCredentials>> =>
    Object.fromEntries(
        SOCIAL_PROVIDERS.flatMap((provider) => {
            const { clientId, clientSecret } = pairs[provider] ?? {}
            return clientId && clientSecret ? [[provider, { clientId, clientSecret }]] : []
        }),
    )
