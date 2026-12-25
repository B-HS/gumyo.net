import { environmentManager, QueryClient } from '@tanstack/react-query'

const QUERY_STALE_TIME_MS = 60_000
const BROWSER_RETRY_COUNT = 1

const createQueryClient = () =>
    new QueryClient({
        defaultOptions: {
            queries: { staleTime: QUERY_STALE_TIME_MS, ...(environmentManager.isServer() ? {} : { retry: BROWSER_RETRY_COUNT }) },
        },
    })

let browserQueryClient: QueryClient | null = null

export const getQueryClient = () => {
    if (environmentManager.isServer()) return createQueryClient()
    browserQueryClient ??= createQueryClient()
    return browserQueryClient
}
