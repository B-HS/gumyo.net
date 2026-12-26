import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'

export type HydratedQueriesProps = PropsWithChildren<{ queryClient: QueryClient; reads: Promise<unknown> }>

/**
 * Waits for the reads and hands their results to the browser. Put it in a `Suspense` whose fallback has the title of the page,
 * so that a slow read does not hold back the navigation. Await the read that decides about the 404 page before it.
 */
export const HydratedQueries: FC<HydratedQueriesProps> = async ({ queryClient, reads, children }) => {
    await reads

    return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>
}
