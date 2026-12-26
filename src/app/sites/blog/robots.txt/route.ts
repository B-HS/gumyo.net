import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

const FILTER_PARAMS = ['tagIds', 'tagId', 'keyword', 'notice', 'status']
const PRIVATE_PATHS = ['/api/', '/login', '/write', '/edit/', '/preview/', '/settings', ...FILTER_PARAMS.map((param) => `/article?*${param}=`)]

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
        sitemap: `${getSiteOrigin('blog')}/sitemap.xml`,
    })
