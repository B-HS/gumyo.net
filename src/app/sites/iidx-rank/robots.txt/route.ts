import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getLocalizedPaths } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

const PRIVATE_PATHS = ['/settings', '/import', '/board/new', '/board/*/edit']

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: ['/', '/api/files/'], disallow: ['/api/', ...getLocalizedPaths('iidx-rank', PRIVATE_PATHS)] },
        sitemap: `${getSiteOrigin('iidx-rank')}/sitemap.xml`,
    })
