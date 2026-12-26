import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { readPublicAddresses } from '@entities/trip/sitemap/sitemap.server'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'
import { BOARDS_PATH, DEVELOPERS_PATH, EXPLORE_PATH, HOME_PATH } from '@shared/trip/constants/route'

type SitemapRecord = { path: string } & Pick<MetadataRoute.Sitemap[number], 'lastModified'>

const STATIC_RECORDS: SitemapRecord[] = [
    { path: HOME_PATH },
    { path: EXPLORE_PATH },
    { path: BOARDS_PATH },
    { path: DEVELOPERS_PATH },
    { path: '/terms' },
    { path: '/privacy' },
]

const readRecords = async (): Promise<SitemapRecord[]> => {
    try {
        const { boards, trips, posts, profiles } = await readPublicAddresses()
        return [
            ...boards.map(({ key, createdAt }) => ({ path: `${BOARDS_PATH}/${encodeURIComponent(key)}`, lastModified: createdAt })),
            ...trips.map(({ shareSlug, updatedAt }) => ({ path: `/s/${encodeURIComponent(shareSlug)}`, lastModified: updatedAt })),
            ...posts.map(({ id, boardKey, updatedAt }) => ({
                path: `${BOARDS_PATH}/${encodeURIComponent(boardKey)}/${encodeURIComponent(id)}`,
                lastModified: updatedAt,
            })),
            ...profiles.map(({ username, updatedAt }) => ({ path: `/u/${encodeURIComponent(username)}`, lastModified: updatedAt })),
        ]
    } catch {
        return []
    }
}

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    await connection()

    return [...STATIC_RECORDS, ...(await readRecords())].flatMap(({ path, ...options }) => createSitemapEntries('trip', path, options))
}

export default sitemap
