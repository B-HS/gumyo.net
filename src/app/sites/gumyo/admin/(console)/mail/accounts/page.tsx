import type { Metadata } from 'next'
import { adminMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { AdminMailAccountList } from '@widgets/gumyo/mail-account-list/admin-mail-account-list.client'
import { adminMailAccountListSchema } from '@widgets/gumyo/mail-account-list/admin-mail-account-list-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 계정' }

export default withConsoleAccess({ section: 'admin', path: '/admin/mail/accounts', permission: 'mail:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(adminMailAccountListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(adminMailAccountListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <AdminMailAccountList query={query} canWrite={can('mail:write')} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
