import type { Metadata } from 'next'
import { calendarEventQueryOptions, calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { calendarIdSchema } from '@entities/hub-calendar/hub-calendar.validate'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { createListHref, parseListQuery } from '@shared/gumyo/lib/list-query'
import { readFirstParam } from '@shared/lib/search-params'
import { getSiteOrigin } from '@shared/server/site-origin'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { EventDetail } from '@widgets/gumyo/event-detail/event-detail.client'
import { eventListSchema } from '@widgets/gumyo/event-list/event-list-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

const LIST_PATH = '/manage/calendar/events'

export const metadata: Metadata = { title: '일정' }

export default withConsoleAccess<{ uid: string }>(
    { section: 'manage', path: '/manage/calendar/events/[uid]' },
    ({ params: { uid }, searchParams }) => {
        const eventId = calendarIdSchema.safeParse(decodeURIComponent(uid)).data ?? null
        const listQuery = parseListQuery(eventListSchema, readFirstParam(searchParams.list) ?? '')

        return (
            <PrefetchQueries
                load={(queryClient) =>
                    Promise.all([
                        eventId !== null && queryClient.prefetchQuery(calendarEventQueryOptions(eventId, fetchAsViewer)),
                        queryClient.prefetchQuery(calendarGroupsQueryOptions(fetchAsViewer)),
                    ])
                }>
                <EventDetail
                    eventId={eventId}
                    listHref={createListHref(LIST_PATH, listQuery, { page: listQuery.page })}
                    calendarOrigin={getSiteOrigin('calendar')}
                />
            </PrefetchQueries>
        )
    },
)
