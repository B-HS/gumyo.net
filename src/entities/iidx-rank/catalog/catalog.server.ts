import 'server-only'
import type { Catalog } from '@entities/iidx-rank/catalog/catalog.dto'
import { readCatalog, readCatalogState } from '@entities/iidx-rank/catalog/catalog.storage'
import { CATALOG_CACHE_TAG } from '@shared/iidx-rank/server/cache-tags'
import { createCachedQuery } from '@shared/iidx-rank/server/create-cached-query'

const CATALOG_CACHE_OPTIONS = { revalidate: 300, tags: () => [CATALOG_CACHE_TAG] }

const loadCatalog = createCachedQuery<[generation: string], Catalog>('catalog', readCatalog, CATALOG_CACHE_OPTIONS)

export const getCatalog = async () => {
    const { generation } = await readCatalogState()
    return await loadCatalog(generation)
}

export const getCatalogForShell = createCachedQuery<[], Catalog>('catalog-shell', readCatalog, CATALOG_CACHE_OPTIONS)
