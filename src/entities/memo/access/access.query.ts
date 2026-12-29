import { queryOptions } from '@tanstack/react-query'
import { accessApi } from '@entities/memo/access/access.api'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

export const accessQueryOptions = (pageId: string) =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.ACCESS(pageId), queryFn: ({ signal }) => accessApi.read(pageId, signal), retry: false, staleTime: 0 })

export const receivedInvitesQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.RECEIVED_INVITES, queryFn: ({ signal }) => accessApi.listReceived(signal), retry: false })
