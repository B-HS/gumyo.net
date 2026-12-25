'use client'

import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { adminPostCountsApiSchema, postEditorApiSchema } from '@entities/post/post-admin.schema'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { QUERY_KEY } from '@shared/query/query-key'

export const adminPostCountsQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.VIEWER.ADMIN_POST_COUNTS,
        queryFn: () => fetchHub('/api/blog/admin/posts/counts', adminPostCountsApiSchema),
    })

/** Counts one visit of a public post. The hub counts a visitor once per post for a while, and throws 404 for posts that are not public. */
export const reportPostView = async (postId: number) => clientFetch(createHubUrl(`/api/blog/posts/${postId}/view`), z.void(), { method: 'POST' })

export const fetchPostEditorState = async (postId: number) => fetchHub(`/api/blog/admin/posts/${postId}`, postEditorApiSchema)
