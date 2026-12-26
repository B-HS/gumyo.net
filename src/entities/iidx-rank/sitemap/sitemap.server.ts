import 'server-only'
import { SitemapSchema } from '@entities/iidx-rank/sitemap/sitemap.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { SITEMAP_REVALIDATE_SECONDS } from '@shared/constants/sitemap'
import { fetchIidxKept } from '@shared/iidx-rank/api/iidx-server-request'

/** Reads the public posts and profiles for search engines, 2,000 of each at most. */
export const getSitemapEntities = () => fetchIidxKept('/sitemap', createApiDataSchema(SitemapSchema), { revalidate: SITEMAP_REVALIDATE_SECONDS })
