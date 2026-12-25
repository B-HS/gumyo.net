import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'

export const dynamic = 'force-static'

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/', disallow: ['/calendar', '/login'] },
    })
