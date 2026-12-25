'use client'

import { queryOptions } from '@tanstack/react-query'
import { getMessagePagePath, MESSAGE_PAGE_SIZE } from '@entities/blog-message/blog-message.constant'
import { messagePageApiSchema } from '@entities/blog-message/blog-message.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const messagePageQueryOptions = (userId: string, page: number) =>
    queryOptions({
        queryKey: QUERY_KEY.BLOG_MESSAGE.PAGE(userId, page),
        queryFn: () => fetchHub(getMessagePagePath(userId), messagePageApiSchema, { page, size: MESSAGE_PAGE_SIZE }),
    })
