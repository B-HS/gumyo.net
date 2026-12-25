import type { Metadata } from 'next'
import { ownMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { mailSyncStatusListQueryOptions, ownMailSyncLogListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { ownMailSyncSchema } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { OwnMailSync } from '@widgets/gumyo/mail-sync/own-mail-sync.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 동기화 기록' }

export default withConsoleAccess({ section: 'manage', path: '/manage/mail/sync' }, ({ searchParams }) => {
    const query = parseListQuery(ownMailSyncSchema, searchParams)

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(ownMailAccountListQueryOptions(fetchAsViewer)),
                    queryClient.prefetchQuery(mailSyncStatusListQueryOptions(fetchAsViewer)),
                    queryClient.prefetchQuery(ownMailSyncLogListQueryOptions(query, fetchAsViewer)),
                ])
            }>
            <OwnMailSync query={query} />
        </PrefetchQueries>
    )
})
