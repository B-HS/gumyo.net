import { type QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'

export const createQueryWrapper = (queryClient: QueryClient) => {
    const Wrapper: FC<PropsWithChildren> = ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    return Wrapper
}
