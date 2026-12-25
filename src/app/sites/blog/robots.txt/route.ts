import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

const FILTER_PARAMS = ['tagIds', 'tagId', 'keyword', 'notice', 'status']
const PRIVATE_PATHS = ['/api/', '/login', '/write', '/edit/', '/preview/', '/settings', ...FILTER_PARAMS.map((param) => `/article?*${param}=`)]
const CLAUDEBOT_CRAWL_DELAY_SECONDS = 10

export const GET = () =>
    createRobotsResponse({
        rules: [
            { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
            {
                userAgent: 'ClaudeBot',
                allow: '/',
                disallow: [...PRIVATE_PATHS, '/_next/image', '/og/', '/md/'],
                crawlDelay: CLAUDEBOT_CRAWL_DELAY_SECONDS,
            },
        ],
        sitemap: `${getSiteOrigin('blog')}/sitemap.xml`,
    })
