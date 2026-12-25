'use client'

import { queryOptions } from '@tanstack/react-query'
import { commentListApiSchema } from '@entities/post-comment/post-comment.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const viewerCommentsQueryOptions = (postId: number) =>
    queryOptions({
        queryKey: QUERY_KEY.VIEWER.COMMENTS(postId),
        queryFn: () => fetchHub('/api/blog/comments', commentListApiSchema, { postId }),
    })
