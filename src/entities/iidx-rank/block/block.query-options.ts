import { queryOptions } from '@tanstack/react-query'
import { fetchBlockList } from '@entities/iidx-rank/block/block.api'
import type { BlockList } from '@entities/iidx-rank/block/block.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const blockListQueryOptions = (queryFn: () => Promise<BlockList> = fetchBlockList) =>
    queryOptions({ queryKey: IIDX_QUERY_KEY.BLOCK.LIST, queryFn })
