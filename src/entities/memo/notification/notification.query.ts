import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { notificationApi } from '@entities/memo/notification/notification.api'
import type { NotificationShelf } from '@entities/memo/notification/notification.schema'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FIRST_CURSOR = ''

/** The first answer also says how many are unread, whatever the shelf is. */
export const notificationsQueryOptions = (shelf: NotificationShelf) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.NOTIFICATIONS_OF(shelf),
        queryFn: ({ pageParam, signal }) => notificationApi.list(shelf, pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        retry: false,
    })

export const schedulesQueryOptions = () =>
    queryOptions({ queryKey: MEMO_QUERY_KEY.SCHEDULES, queryFn: ({ signal }) => notificationApi.listSchedules(signal), retry: false })
