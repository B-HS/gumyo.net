import 'server-only'
import { z } from 'zod'
import { getSiteConfig, SITE_IDS, SITES, type SiteId } from '@shared/constants/site'
import { createEnv } from '@shared/server/create-env'

const WEB_PROTOCOL = /^https?$/
const PORT_SUFFIX = /:\d+$/
const DEVELOPMENT_PORT = 3000

const getRuntimeEnv = createEnv('', { NODE_ENV: z.string().optional() })

const SITE_ENV_SHAPE = {
    SITE_URL: z
        .url({ protocol: WEB_PROTOCOL })
        .transform((url) => new URL(url).origin)
        .optional()
        .catch(undefined),
}

const isDevelopment = () => getRuntimeEnv().NODE_ENV === 'development'

const canOverrideOrigin = (site: SiteId) => {
    const { originOverride } = getSiteConfig(site)
    return originOverride === 'development' ? isDevelopment() : originOverride === 'always'
}

const getDevelopmentHostname = (site: SiteId) => `${site}.localhost`

const toHostname = (host: string) => host.toLowerCase().replace(PORT_SUFFIX, '')

export const getSiteOrigin = (site: SiteId) => {
    const { envPrefix, origin } = getSiteConfig(site)
    if (!canOverrideOrigin(site)) return origin
    return createEnv(envPrefix, SITE_ENV_SHAPE)().SITE_URL ?? origin
}

export const getTrustedOrigins = (site: SiteId) => [
    getSiteOrigin(site),
    ...(isDevelopment() ? [`http://${getDevelopmentHostname(site)}:${DEVELOPMENT_PORT}`] : []),
]

const SITE_BY_HOSTNAME = new Map([
    ...SITE_IDS.map((site) => [new URL(getSiteOrigin(site)).hostname, site] as const),
    ...SITE_IDS.map((site) => [getDevelopmentHostname(site), site] as const),
    ...SITE_IDS.map((site) => [new URL(SITES[site].origin).hostname, site] as const),
])

export const findSiteByHost = (host: string) => SITE_BY_HOSTNAME.get(toHostname(host)) ?? null

export const isProductionHost = (site: SiteId, host: string) => toHostname(host) === new URL(SITES[site].origin).hostname
