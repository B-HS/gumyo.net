import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'
import { SITE_UPDATED_AT } from '@shared/scan-cropper/constants/site'

const PAGE_PATHS = ['/', '/pwa']

const sitemap = () => PAGE_PATHS.flatMap((path) => createSitemapEntries('scan-cropper', path, { lastModified: SITE_UPDATED_AT }))

export default sitemap
