import type { Metadata } from 'next'
import { deletedCalendarEventsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { DeletedEventList } from '@widgets/gumyo/calendar-admin/deleted-event-list.client'
import { deletedEventListSchema, toDeletedEventListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '삭제 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/calendar/deleted', permission: 'calendar:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(deletedEventListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(deletedCalendarEventsQueryOptions(toDeletedEventListQuery(query), fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <DeletedEventList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
