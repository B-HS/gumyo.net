import type { MetadataRoute } from 'next'
import { unstable_rethrow } from 'next/navigation'
import { connection } from 'next/server'
import { getPublicSites } from '@entities/memo/publication/public-page.server'
import { createPublicHref } from '@shared/memo/lib/public-address'
import { getSiteOrigin } from '@shared/server/site-origin'

const readSites = async () => {
    try {
        return await getPublicSites()
    } catch (error) {
        unstable_rethrow(error)
        console.error('[sitemap] 배포한 메모를 읽지 못했다', error)
        return []
    }
}

/** Only what its owner lets search engines show. */
const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    await connection()
    const origin = getSiteOrigin('memo')
    return (await readSites()).map(({ slug, updatedAt }) => ({ url: `${origin}${createPublicHref(slug)}`, lastModified: updatedAt }))
}

export default sitemap
