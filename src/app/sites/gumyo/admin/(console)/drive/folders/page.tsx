import type { Metadata } from 'next'
import { adminDriveFolderListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { driveFolderListSchema } from '@widgets/gumyo/drive-admin/drive-admin-query'
import { DriveFolderList } from '@widgets/gumyo/drive-admin/drive-folder-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '폴더' }

export default withConsoleAccess({ section: 'admin', path: '/admin/drive/folders', permission: 'drive:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(driveFolderListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(adminDriveFolderListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <DriveFolderList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
