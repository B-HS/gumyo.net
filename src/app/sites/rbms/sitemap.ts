import { connection } from 'next/server'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'
import { LOGIN_PATH, SIGNUP_PATH } from '@shared/rbms/constants/route'

const PATHNAMES = ['/', '/search', '/leaderboards', '/tables', '/courses', '/guide', LOGIN_PATH, SIGNUP_PATH]

const sitemap = async () => {
    await connection()

    return PATHNAMES.flatMap((pathname) => createSitemapEntries('rbms', pathname))
}

export default sitemap
