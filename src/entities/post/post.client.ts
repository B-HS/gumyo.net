'use client'

import { queryOptions } from '@tanstack/react-query'
import { adminPostCountsApiSchema, postEditorApiSchema } from '@entities/post/post-admin.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const adminPostCountsQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.VIEWER.ADMIN_POST_COUNTS,
        queryFn: () => fetchHub('/api/blog/admin/posts/counts', adminPostCountsApiSchema),
    })

export const fetchPostEditorState = async (postId: number) => fetchHub(`/api/blog/admin/posts/${postId}`, postEditorApiSchema)
