import type { Metadata } from 'next'
import { adminCalendarEventsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { CalendarEventList } from '@widgets/gumyo/calendar-admin/calendar-event-list.client'
import { calendarEventListSchema, toCalendarListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '일정' }

export default withConsoleAccess({ section: 'admin', path: '/admin/calendar/events', permission: 'calendar:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(calendarEventListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(adminCalendarEventsQueryOptions(toCalendarListQuery(query), fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <CalendarEventList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
