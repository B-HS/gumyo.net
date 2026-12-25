import type { Metadata } from 'next'
import { calendarEventListQueryOptions, calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { EventList } from '@widgets/gumyo/event-list/event-list.client'
import { eventListSchema } from '@widgets/gumyo/event-list/event-list-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '일정' }

export default withConsoleAccess({ section: 'manage', path: '/manage/calendar/events' }, ({ viewer, searchParams }) => {
    const query = parseListQuery(eventListSchema, searchParams)

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(calendarEventListQueryOptions(query, fetchAsViewer)),
                    queryClient.prefetchQuery(calendarGroupsQueryOptions(fetchAsViewer)),
                ])
            }>
            <EventList query={query} timezone={viewer.timezone ?? KST_TIME_ZONE} />
        </PrefetchQueries>
    )
})
