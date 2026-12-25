import type { Metadata } from 'next'
import { assetDetailQueryOptions, folderTreeQueryOptions } from '@entities/drive/drive.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readFirstParam } from '@shared/lib/search-params'
import { AssetDetail } from '@widgets/gumyo/asset-detail/asset-detail.client'
import { AssetMissing } from '@widgets/gumyo/asset-detail/asset-missing'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '파일' }

export default withConsoleAccess<{ assetId: string }>(
    { section: 'manage', path: '/manage/drive/assets/[assetId]' },
    ({ viewer, params, searchParams }) => {
        const assetId = parsePositiveInt(params.assetId)
        if (assetId === null) return <AssetMissing />

        const userId = viewer.user.id

        return (
            <PrefetchQueries
                load={(queryClient) =>
                    Promise.all([
                        queryClient.prefetchQuery(assetDetailQueryOptions(userId, assetId, { request: fetchAsViewer, isTracked: false })),
                        queryClient.prefetchQuery(folderTreeQueryOptions(userId, fetchAsViewer)),
                    ])
                }>
                <AssetDetail assetId={assetId} userId={userId} listSearch={readFirstParam(searchParams.list)} />
            </PrefetchQueries>
        )
    },
)
