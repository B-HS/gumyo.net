import { createSiteOgImage, type SiteOgSource } from '@features/blog/seo/og-image-url'
import { LOG_DESCRIPTION, RSS_ALTERNATE_TYPE, SITE_OG_IMAGE_ALT } from '@features/blog/seo/seo.constant'
import { createLogPagePath, LOG_FIRST_PAGE } from '@shared/blog/constants/log-path'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'

const LOG_TITLE = '로그'

export const buildLogTitle = (page: number) => (page > LOG_FIRST_PAGE ? `${LOG_TITLE} - ${page}페이지` : LOG_TITLE)

export const buildLogMetadata = (page: number, ogSource: SiteOgSource) =>
    createPageMetadata('blog', {
        path: createLogPagePath(page),
        title: buildLogTitle(page),
        description: page > LOG_FIRST_PAGE ? `${LOG_DESCRIPTION} ${page}페이지.` : LOG_DESCRIPTION,
        image: createSiteOgImage(SITE_OG_IMAGE_ALT.LOG, ogSource),
        types: RSS_ALTERNATE_TYPE,
    })
