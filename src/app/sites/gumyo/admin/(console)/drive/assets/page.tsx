import type { Metadata } from 'next'
import { adminDriveAssetListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { driveAssetListSchema } from '@widgets/gumyo/drive-admin/drive-admin-query'
import { DriveAssetList } from '@widgets/gumyo/drive-admin/drive-asset-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '파일' }

export default withConsoleAccess({ section: 'admin', path: '/admin/drive/assets', permission: 'drive:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(driveAssetListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(adminDriveAssetListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <DriveAssetList query={query} canDelete={can('drive:delete')} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})
