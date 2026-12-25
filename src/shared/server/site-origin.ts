import 'server-only'
import { z } from 'zod'
import { getSiteConfig, SITE_IDS, SITES, type SiteId } from '@shared/constants/site'
import { createEnv } from '@shared/server/create-env'

const WEB_PROTOCOL = /^https?$/
const PORT_SUFFIX = /:\d+$/

const getRuntimeEnv = createEnv('', { NODE_ENV: z.string().optional() })

const SITE_ENV_SHAPE = {
    SITE_URL: z
        .url({ protocol: WEB_PROTOCOL })
        .transform((url) => new URL(url).origin)
        .optional()
        .catch(undefined),
}

const canOverrideOrigin = (site: SiteId) => {
    const { originOverride } = getSiteConfig(site)
    if (originOverride === 'development') return getRuntimeEnv().NODE_ENV === 'development'
    return originOverride === 'always'
}

const toHostname = (host: string) => host.toLowerCase().replace(PORT_SUFFIX, '')

export const getSiteOrigin = (site: SiteId) => {
    const { envPrefix, origin } = getSiteConfig(site)
    if (!canOverrideOrigin(site)) return origin
    return createEnv(envPrefix, SITE_ENV_SHAPE)().SITE_URL ?? origin
}

const SITE_BY_HOSTNAME = new Map([
    ...SITE_IDS.map((site) => [new URL(getSiteOrigin(site)).hostname, site] as const),
    ...SITE_IDS.map((site) => [`${site}.localhost`, site] as const),
    ...SITE_IDS.map((site) => [new URL(SITES[site].origin).hostname, site] as const),
])

export const findSiteByHost = (host: string) => SITE_BY_HOSTNAME.get(toHostname(host)) ?? null

export const isProductionHost = (site: SiteId, host: string) => toHostname(host) === new URL(SITES[site].origin).hostname
