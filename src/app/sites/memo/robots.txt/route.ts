import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { PUBLIC_PATH } from '@shared/memo/lib/public-address'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: `${PUBLIC_PATH}/`, disallow: '/' },
        sitemap: `${getSiteOrigin('memo')}/sitemap.xml`,
    })
