'use client'

import { queryOptions } from '@tanstack/react-query'
import { getMessagePagePath, MESSAGE_PAGE_SIZE, MESSAGE_TIMELINE_PATH } from '@entities/blog-message/blog-message.constant'
import { messagePageApiSchema, messageTimelineApiSchema, type MessageTimelineQuery } from '@entities/blog-message/blog-message.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const messagePageQueryOptions = (userId: string, page: number) =>
    queryOptions({
        queryKey: QUERY_KEY.BLOG_MESSAGE.PAGE(userId, page),
        queryFn: () => fetchHub(getMessagePagePath(userId), messagePageApiSchema, { page, size: MESSAGE_PAGE_SIZE }),
    })

export const messageTimelineQueryOptions = ({ cursor, limit = MESSAGE_PAGE_SIZE }: MessageTimelineQuery = {}) =>
    queryOptions({
        queryKey: QUERY_KEY.BLOG_MESSAGE.TIMELINE({ cursor, limit }),
        queryFn: () => fetchHub(MESSAGE_TIMELINE_PATH, messageTimelineApiSchema, { cursor, limit }),
    })
