import 'server-only'
import { publicPageSchema, publicSitesSchema } from '@entities/memo/publication/public-page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { fetchAsViewerOrNull, fetchPublic } from '@shared/api/hub-server-fetch'

const PUBLIC_PATH = '/api/memo/public'
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PAGE_ID_PATTERN = /^[\w-]{1,64}$/

const pageResponseSchema = createApiDataSchema(publicPageSchema)
const sitesResponseSchema = createApiDataSchema(publicSitesSchema)

/** Reads a published memo as the visitor sees it, or `null` when there is none. It is never cached, so that it closes as soon as its owner wants that. */
export const getPublicPage = async (slug: string, pageId: string | null) => {
    if (!SLUG_PATTERN.test(slug) || (pageId !== null && !PAGE_ID_PATTERN.test(pageId))) return null
    return fetchAsViewerOrNull(pageId === null ? `${PUBLIC_PATH}/${slug}` : `${PUBLIC_PATH}/${slug}/pages/${pageId}`, pageResponseSchema)
}

/** What search engines may know. */
export const getPublicSites = () => fetchPublic(PUBLIC_PATH, sitesResponseSchema, { tags: [], revalidate: 3600 })
