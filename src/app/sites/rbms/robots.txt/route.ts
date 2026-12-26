import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getLocalizedPaths } from '@shared/lib/seo/localized-url'
import { PROTECTED_PATHS } from '@shared/rbms/constants/route'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/', disallow: ['/api/', ...getLocalizedPaths('rbms', PROTECTED_PATHS)] },
        sitemap: `${getSiteOrigin('rbms')}/sitemap.xml`,
    })
