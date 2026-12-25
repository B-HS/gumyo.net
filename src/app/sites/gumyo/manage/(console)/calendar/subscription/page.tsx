import type { Metadata } from 'next'
import { calendarSubscriptionQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { SubscriptionDetail } from '@widgets/gumyo/subscription-detail/subscription-detail.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '구독 주소' }

export default withConsoleAccess({ section: 'manage', path: '/manage/calendar/subscription' }, () => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(calendarSubscriptionQueryOptions(fetchAsViewer))}>
        <SubscriptionDetail />
    </PrefetchQueries>
))
