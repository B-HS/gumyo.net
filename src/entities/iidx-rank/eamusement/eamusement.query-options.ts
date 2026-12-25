import { queryOptions } from '@tanstack/react-query'
import { fetchImportStatus } from '@entities/iidx-rank/eamusement/eamusement.api'
import type { ImportStatusResponse } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const importStatusQueryOptions = (queryFn: () => Promise<ImportStatusResponse> = fetchImportStatus) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.EAMUSEMENT.STATUS, queryFn: () => queryFn() })
