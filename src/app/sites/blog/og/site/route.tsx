import { connection } from 'next/server'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { OgSiteCard } from '@features/blog/og/og-site-card'
import { SITE_OG_IMAGE_SIZE } from '@features/blog/seo/og-image-url'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'

export const GET = async () => {
    await connection()
    const { profile, githubHref } = await getSiteSettings()

    return createOgImageResponse(<OgSiteCard profile={profile} githubHref={githubHref} />, { size: SITE_OG_IMAGE_SIZE })
}
