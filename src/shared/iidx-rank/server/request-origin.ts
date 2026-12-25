import 'server-only'
import { getEnv } from '@shared/iidx-rank/server/env'
import { getTrustedOrigins } from '@shared/server/site-origin'
import { isTrustedOrigin } from '@shared/server/trusted-origin'

const LOCAL_HOSTNAME_PATTERN = /^(?:localhost|127\.0\.0\.1|.+\.localhost)$/

const getLocalAuthOrigins = () => {
    const { hostname, origin } = new URL(getEnv().BETTER_AUTH_URL)
    return LOCAL_HOSTNAME_PATTERN.test(hostname) ? [origin] : []
}

export const getSiteRequestOrigins = () => [...new Set([...getTrustedOrigins('iidx-rank'), ...getLocalAuthOrigins()])]

export const isSiteRequestOrigin = (origin: string | null) => isTrustedOrigin(origin, getSiteRequestOrigins())

export const isExtensionOrigin = (origin: string | null) => isTrustedOrigin(origin, getEnv().EXTENSION_ORIGINS)
