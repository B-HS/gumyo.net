import type { Metadata } from 'next'
import { assetListQueryOptions, folderTreeQueryOptions, quotaQueryOptions } from '@entities/drive/drive.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { getSiteOrigin } from '@shared/server/site-origin'
import { AssetList } from '@widgets/gumyo/asset-list/asset-list.client'
import { ASSET_LIST_PATH, assetListSchema, toAssetListQuery } from '@widgets/gumyo/asset-list/asset-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '파일' }

export default withConsoleAccess({ section: 'manage', path: ASSET_LIST_PATH }, ({ viewer, searchParams }) => {
    const { id: userId } = viewer.user
    const query = parseListQuery(assetListSchema, searchParams)

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(assetListQueryOptions(userId, toAssetListQuery(query), fetchAsViewer)),
                    queryClient.prefetchQuery(folderTreeQueryOptions(userId, fetchAsViewer)),
                    queryClient.prefetchQuery(quotaQueryOptions(userId, fetchAsViewer)),
                ])
            }>
            <AssetList userId={userId} query={query} storageOrigin={getSiteOrigin('storage')} />
        </PrefetchQueries>
    )
})
