import { queryOptions } from '@tanstack/react-query'
import { fetchCatalog } from '@entities/iidx-rank/catalog/catalog.api'
import type { Catalog } from '@entities/iidx-rank/catalog/catalog.dto'
import { CATALOG_QUERY_STALE_TIME_MS, IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const catalogQueryOptions = (queryFn: () => Promise<Catalog> = fetchCatalog) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.CATALOG.LIST, queryFn: () => queryFn(), staleTime: CATALOG_QUERY_STALE_TIME_MS })
