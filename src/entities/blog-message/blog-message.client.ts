'use client'

import { queryOptions } from '@tanstack/react-query'
import { MESSAGE_PAGE_SIZE, MESSAGE_TIMELINE_PATH } from '@entities/blog-message/blog-message.constant'
import { messageTimelineApiSchema, type MessageTimelineQuery } from '@entities/blog-message/blog-message.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

export const messageTimelineQueryOptions = ({ cursor, limit = MESSAGE_PAGE_SIZE }: MessageTimelineQuery = {}) =>
    queryOptions({
        queryKey: QUERY_KEY.BLOG_MESSAGE.TIMELINE({ cursor, limit }),
        queryFn: () => fetchHub(MESSAGE_TIMELINE_PATH, messageTimelineApiSchema, { cursor, limit }),
    })
