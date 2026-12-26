import 'server-only'
import type { QueryClient } from '@tanstack/react-query'
import { readComments, readOpenReports, readPostLike } from '@entities/trip/community/community.server'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

export const prefetchComments = async (queryClient: QueryClient, postId: string) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.COMMUNITY.COMMENTS(postId), queryFn: () => readComments(postId) })

export const prefetchPostLike = async (queryClient: QueryClient, postId: string) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.COMMUNITY.POST_LIKE(postId), queryFn: () => readPostLike(postId) })

/** The hub answers only administrators, so do not ask for anybody else. */
export const prefetchOpenReports = async (queryClient: QueryClient, page: number) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.REPORT.LIST(page), queryFn: () => readOpenReports(page) })
