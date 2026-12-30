import { type DefaultOptions, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'

/** A client that gives up after the first failure, so a test of an error does not wait for the retries. */
export const createTestQueryClient = (queries?: DefaultOptions['queries']) =>
    new QueryClient({ defaultOptions: { queries: { retry: false, ...queries } } })

export const createQueryWrapper = (queryClient: QueryClient = createTestQueryClient()) => {
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    return Wrapper
}
