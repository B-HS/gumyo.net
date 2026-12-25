import 'server-only'
import type { QueryClient } from '@tanstack/react-query'
import { findComments } from '@entities/trip/community/comment.repository'
import { findPostLikeState } from '@entities/trip/community/post-like.repository'
import { findOpenReportPage } from '@entities/trip/report/report.repository'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

export const prefetchComments = async (queryClient: QueryClient, postId: string, viewerId: string | null) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.COMMUNITY.COMMENTS(postId), queryFn: () => findComments(postId, viewerId) })

export const prefetchPostLike = async (queryClient: QueryClient, postId: string, viewerId: string | null) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.COMMUNITY.POST_LIKE(postId), queryFn: () => findPostLikeState(postId, viewerId) })

/** Does not check the role, so the page has to turn away everyone but an administrator first. */
export const prefetchOpenReports = async (queryClient: QueryClient, page: number) =>
    queryClient.prefetchQuery({ queryKey: TRIP_QUERY_KEY.REPORT.LIST(page), queryFn: () => findOpenReportPage(page) })
