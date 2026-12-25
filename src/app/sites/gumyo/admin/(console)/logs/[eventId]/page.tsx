import type { Metadata } from 'next'
import { logEventQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readFirstParam } from '@shared/lib/search-params'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { LogEventDetail } from '@widgets/gumyo/log-event-detail/log-event-detail.client'
import { LogEventMissing } from '@widgets/gumyo/log-event-detail/log-event-missing'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '로그 이벤트' }

export default withConsoleAccess<{ eventId: string }>(
    { section: 'admin', path: '/admin/logs/[eventId]', permission: 'log:read' },
    ({ can, params, searchParams }) => {
        const eventId = parsePositiveInt(params.eventId)
        if (eventId === null) return <LogEventMissing />

        return (
            <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(logEventQueryOptions(eventId, fetchAsViewer))}>
                <LogEventDetail eventId={eventId} listSearch={readFirstParam(searchParams.list)} canWrite={can('log:write')} />
            </PrefetchQueries>
        )
    },
)
