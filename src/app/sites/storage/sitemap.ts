import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'
import { LOGIN_PATH } from '@shared/storage/constants/site'

const PUBLIC_PATHS = ['/', LOGIN_PATH] as const

const sitemap = () => PUBLIC_PATHS.flatMap((path) => createSitemapEntries('storage', path))

export default sitemap
