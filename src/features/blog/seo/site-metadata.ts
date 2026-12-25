import type { SiteSettings } from '@entities/site-settings/site-settings'
import { createSiteOgImage } from '@features/blog/seo/og-image-url'
import { HOME_PATH, RSS_ALTERNATE_TYPE } from '@features/blog/seo/seo.constant'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import { getEnv } from '@shared/blog/server/env'
import { getBlogUrl } from '@shared/blog/server/get-blog-url'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'

const createVerification = () => {
    const { GOOGLE_SITE_VERIFICATION: google, NAVER_SITE_VERIFICATION: naver, BING_SITE_VERIFICATION: bing } = getEnv()

    return {
        ...(google ? { google } : {}),
        other: { ...(naver ? { 'naver-site-verification': naver } : {}), ...(bing ? { 'msvalidate.01': bing } : {}) },
    }
}

export const buildRootMetadata = (siteSettings: SiteSettings) => {
    const { name } = siteSettings.profile

    return createRootMetadata('blog', {
        description: BLOG_DESCRIPTION,
        image: createSiteOgImage(BLOG_NAME, siteSettings),
        overrides: {
            authors: [{ name, url: getBlogUrl(HOME_PATH) }],
            creator: name,
            publisher: name,
            alternates: { types: RSS_ALTERNATE_TYPE },
            verification: createVerification(),
        },
    })
}
