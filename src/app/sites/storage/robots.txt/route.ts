import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/', disallow: ['/storage', '/mypage'] },
        sitemap: `${getSiteOrigin('storage')}/sitemap.xml`,
    })
