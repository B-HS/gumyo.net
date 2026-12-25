import 'server-only'
import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'
import { getQueryClient } from '@shared/query/query-client'

export type PrefetchQueriesProps = PropsWithChildren<{ load: (queryClient: QueryClient) => Promise<unknown> }>

/**
 * Reads the queries of a screen on the server, so that its first HTML has the data. Call `queryClient.prefetchQuery` in `load`.
 * A query that failed is left out and the browser reads it again, so the screen opens while the hub is down.
 */
export const PrefetchQueries: FC<PrefetchQueriesProps> = async ({ load, children }) => {
    const queryClient = getQueryClient()
    await load(queryClient)

    return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>
}
