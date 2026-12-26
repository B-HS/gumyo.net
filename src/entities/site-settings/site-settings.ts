import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import type { SiteLinkIcon } from '@entities/site-settings/site-link.schema'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { adminSiteSettingsApiSchema, siteSettingsApiSchema } from '@entities/site-settings/site-settings.schema'
import { fetchAsViewer, fetchPublic } from '@shared/api/hub-server-fetch'
import { limitPageLifetime } from '@shared/server/limit-page-lifetime'

const GITHUB_ICON = 'github' satisfies SiteLinkIcon

export const SITE_SETTINGS_CACHE_TAG = 'site-settings'

/** Reads the public profile and links. When the hub fails, the page still renders with the default profile and no links, and is saved for a short time only. */
export const getSiteSettings = async () => {
    try {
        const { profile, about, tools } = await fetchPublic('/api/blog/site-settings', siteSettingsApiSchema, { tags: [SITE_SETTINGS_CACHE_TAG] })

        return { profile: profile ?? DEFAULT_SITE_PROFILE, about, tools, githubHref: about.find(({ icon }) => icon === GITHUB_ICON)?.href ?? null }
    } catch (error) {
        unstable_rethrow(error)
        console.error('[site-settings] 사이트 설정을 불러오지 못해 기본값으로 대신한다', error)
        await limitPageLifetime()
        return { profile: DEFAULT_SITE_PROFILE, about: [], tools: [], githubHref: null }
    }
}

export type SiteSettings = Awaited<ReturnType<typeof getSiteSettings>>

export const getAdminSiteSettings = async () => fetchAsViewer('/api/blog/admin/site-settings', adminSiteSettingsApiSchema)
