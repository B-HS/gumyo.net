import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { BOARD_PATHNAME, getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { USERS_PATHNAME } from '@entities/iidx-rank/profile/profile-page'
import { getSitemapEntities } from '@entities/iidx-rank/sitemap/sitemap.server'
import { PRIVACY_PATHNAME } from '@shared/iidx-rank/constants/site'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'

const STATIC_PATHNAMES = ['/', '/table', PRIVACY_PATHNAME]

const createEntries = (pathname: string, lastModified?: string) => createSitemapEntries('iidx-rank', pathname, { lastModified })

const sitemap = async () => {
    await connection()

    const { posts, profiles } = await getSitemapEntities()

    return [
        ...STATIC_PATHNAMES.flatMap((pathname) => createEntries(pathname)),
        ...createEntries(BOARD_PATHNAME, posts[0]?.updatedAt),
        ...createEntries(USERS_PATHNAME, profiles[0]?.updatedAt),
        ...posts.flatMap(({ id, updatedAt }) => createEntries(getBoardPostPathname(id), updatedAt)),
        ...profiles.flatMap(({ handle, updatedAt }) => createEntries(getProfilePathname(handle), updatedAt)),
    ] satisfies MetadataRoute.Sitemap
}

export default sitemap
