import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getLocalizedPaths } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

const PRIVATE_PATHS = ['/trips', '/settings', '/admin', '/login', '/signup', '/verify-email']

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/', disallow: [...getLocalizedPaths('trip', PRIVATE_PATHS), '/api/'] },
        sitemap: `${getSiteOrigin('trip')}/sitemap.xml`,
    })
