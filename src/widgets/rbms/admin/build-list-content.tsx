import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { clientBuildsQueryOptions } from '@entities/rbms/client-build/client-build.query-options'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import { BuildListPanel } from '@widgets/rbms/admin/build-list-panel'

/** Call `requireAdmin` before it is drawn. A list that could not be read here is read again by the browser. */
export const BuildListContent = async () => {
    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(clientBuildsQueryOptions(fetchRbmsAsViewer))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <BuildListPanel />
        </HydrationBoundary>
    )
}
