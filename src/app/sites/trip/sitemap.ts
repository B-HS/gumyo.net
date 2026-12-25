import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import { findBoards, findPublicPostsForSitemap } from '@entities/trip/community/post.repository'
import { findPublicProfilesForSitemap } from '@entities/trip/profile/profile.repository'
import { findPublicTripsForSitemap } from '@entities/trip/trip/trip-explore.repository'
import { SITEMAP_REVALIDATE_SECONDS } from '@shared/constants/sitemap'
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

const findBoardRecords = async () =>
    (await findBoards()).map(({ key, createdAt }): SitemapRecord => ({
        path: `${BOARDS_PATH}/${encodeURIComponent(key)}`,
        lastModified: createdAt.toISOString(),
    }))

const findTripRecords = async () =>
    (await findPublicTripsForSitemap()).flatMap(({ shareSlug, updatedAt }): SitemapRecord[] =>
        shareSlug === null
            ? []
            : [
                  {
                      path: `/s/${encodeURIComponent(shareSlug)}`,
                      lastModified: updatedAt.toISOString(),
                  },
              ],
    )

const findPostRecords = async () =>
    (await findPublicPostsForSitemap()).map(({ id, boardKey, updatedAt }): SitemapRecord => ({
        path: `${BOARDS_PATH}/${encodeURIComponent(boardKey)}/${encodeURIComponent(id)}`,
        lastModified: updatedAt.toISOString(),
    }))

const findProfileRecords = async () =>
    (await findPublicProfilesForSitemap()).flatMap(({ username, updatedAt }): SitemapRecord[] =>
        username === null
            ? []
            : [
                  {
                      path: `/u/${encodeURIComponent(username)}`,
                      lastModified: updatedAt.toISOString(),
                  },
              ],
    )

const createRecordReader = (name: string, load: () => Promise<SitemapRecord[]>) => {
    const getRecords = unstable_cache(load, ['trip', 'sitemap', name], { revalidate: SITEMAP_REVALIDATE_SECONDS })

    return async () => {
        try {
            return await getRecords()
        } catch {
            return []
        }
    }
}

const RECORD_READERS = [
    createRecordReader('boards', findBoardRecords),
    createRecordReader('trips', findTripRecords),
    createRecordReader('posts', findPostRecords),
    createRecordReader('profiles', findProfileRecords),
]

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    await connection()

    const records = await Promise.all(RECORD_READERS.map((readRecords) => readRecords()))
    return [...STATIC_RECORDS, ...records.flat()].flatMap(({ path, ...options }) => createSitemapEntries('trip', path, options))
}

export default sitemap
