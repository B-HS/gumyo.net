import type { Metadata } from 'next'
import { calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { EventGroupList } from '@widgets/gumyo/event-group-list/event-group-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '일정 그룹' }

export default withConsoleAccess({ section: 'manage', path: '/manage/calendar/groups' }, () => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(calendarGroupsQueryOptions(fetchAsViewer))}>
        <EventGroupList />
    </PrefetchQueries>
))
