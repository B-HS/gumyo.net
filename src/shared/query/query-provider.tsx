'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import type { FC, PropsWithChildren } from 'react'
import { getQueryClient } from '@shared/query/query-client'

export const QueryProvider: FC<PropsWithChildren> = ({ children }) => <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>
