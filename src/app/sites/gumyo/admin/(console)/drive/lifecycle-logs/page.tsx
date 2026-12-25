import type { Metadata } from 'next'
import { driveMoveListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { driveMoveListSchema } from '@widgets/gumyo/drive-admin/drive-admin-query'
import { DriveMoveList } from '@widgets/gumyo/drive-admin/drive-move-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '이동 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/drive/lifecycle-logs', permission: 'drive:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(driveMoveListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(driveMoveListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <DriveMoveList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
