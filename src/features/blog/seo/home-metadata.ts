import { createSiteOgImage, type SiteOgSource } from '@features/blog/seo/og-image-url'
import { HOME_PATH, RSS_ALTERNATE_TYPE, SITE_OG_IMAGE_ALT } from '@features/blog/seo/seo.constant'
import { BLOG_DESCRIPTION, BLOG_NAME } from '@shared/blog/constants/owner'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'

export const buildHomeMetadata = (ogSource: SiteOgSource) =>
    createPageMetadata('blog', {
        path: HOME_PATH,
        title: { absolute: BLOG_NAME },
        description: BLOG_DESCRIPTION,
        image: createSiteOgImage(SITE_OG_IMAGE_ALT.HOME, ogSource),
        types: RSS_ALTERNATE_TYPE,
    })
