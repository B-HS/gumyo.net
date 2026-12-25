import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'
import { getSiteOrigin } from '@shared/server/site-origin'

export const dynamic = 'force-static'

export const GET = () =>
    createRobotsResponse({
        rules: { userAgent: '*', allow: '/' },
        sitemap: `${getSiteOrigin('scan-cropper')}/sitemap.xml`,
        host: new URL(getSiteOrigin('scan-cropper')).host,
    })
