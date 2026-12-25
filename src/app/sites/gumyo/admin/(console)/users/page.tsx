import type { Metadata } from 'next'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import { userListQuerySchema } from '@entities/gumyo/user/user.schema'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { UserList } from '@widgets/gumyo/user-list/user-list.client'

export const metadata: Metadata = { title: '사용자' }

export default withConsoleAccess({ section: 'admin', path: '/admin/users', permission: 'user:list' }, ({ can, searchParams }) => {
    const query = parseListQuery(userListQuerySchema, searchParams)

    return (
        <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(userListQueryOptions(query, fetchAsViewer))}>
            <UserList query={query} canOpenUsers={can('user:get')} />
        </PrefetchQueries>
    )
})
