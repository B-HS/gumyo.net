import type { Metadata } from 'next'
import { adminCalendarSubscriptionsQueryOptions } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { CalendarSubscriptionList } from '@widgets/gumyo/calendar-admin/calendar-subscription-list.client'
import { calendarSubscriptionListSchema, toCalendarListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '구독' }

export default withConsoleAccess(
    { section: 'admin', path: '/admin/calendar/subscriptions', permission: 'calendar:read' },
    ({ can, searchParams }) => {
        const query = parseListQuery(calendarSubscriptionListSchema, searchParams)

        return (
            <PrefetchQueries
                load={(queryClient) => queryClient.prefetchQuery(adminCalendarSubscriptionsQueryOptions(toCalendarListQuery(query), fetchAsViewer))}>
                <CalendarSubscriptionList query={query} canWrite={can('calendar:write')} canOpenUsers={can('user:get')} />
            </PrefetchQueries>
        )
    },
)
