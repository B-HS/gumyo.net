import { queryOptions } from '@tanstack/react-query'
import { replaySchema } from '@entities/rbms/replay/replay.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const replayQueryOptions = (replayId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.REPLAY.DETAIL(replayId),
        queryFn: () => request(`/replays/${encodeURIComponent(replayId)}`, replaySchema),
    })
