import type { Metadata } from 'next'
import { adminMailAccountQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { adminMailSyncLogListQueryOptions, mailSyncSessionListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { AdminMailSync } from '@widgets/gumyo/mail-sync/admin-mail-sync.client'
import { parseAdminMailSyncQuery, SESSION_VIEW } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 동기화 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/mail/sync', permission: 'mail:read' }, ({ can, searchParams }) => {
    const address = parseAdminMailSyncQuery(searchParams)
    const { accountId, userId } = address.conditions
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    address.view === SESSION_VIEW
                        ? queryClient.prefetchQuery(mailSyncSessionListQueryOptions(address.conditions, fetchAsViewer))
                        : queryClient.prefetchQuery(adminMailSyncLogListQueryOptions(address.conditions, fetchAsViewer)),
                    userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(userId, fetchAsViewer)) : undefined,
                    accountId ? queryClient.prefetchQuery(adminMailAccountQueryOptions(accountId, fetchAsViewer)) : undefined,
                ])
            }>
            <AdminMailSync address={address} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
