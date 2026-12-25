import type { Metadata } from 'next'
import { adminCalendarGroupsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { CalendarGroupList } from '@widgets/gumyo/calendar-admin/calendar-group-list.client'
import { calendarGroupListSchema } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '일정 그룹' }

export default withConsoleAccess({ section: 'admin', path: '/admin/calendar/groups', permission: 'calendar:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(calendarGroupListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(adminCalendarGroupsQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <CalendarGroupList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
