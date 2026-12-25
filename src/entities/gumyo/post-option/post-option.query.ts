import { queryOptions } from '@tanstack/react-query'
import { adminPostListApiSchema } from '@entities/post/post-admin.schema'
import { fetchHub } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

const POST_OPTION_LIMIT = 20

/** Posts of any status whose title or body has `keyword`, for a filter that picks one. Without it the first posts of the list are read. */
export const postOptionListQueryOptions = (keyword: string) =>
    queryOptions({
        queryKey: [...QUERY_KEY.VIEWER.ALL, 'console', 'post-options', keyword],
        queryFn: () => fetchHub('/api/blog/posts', adminPostListApiSchema, { view: 'summary', status: 'all', keyword, limit: POST_OPTION_LIMIT }),
        select: ({ data }) => data.map(({ postId, title }) => ({ postId, title })),
    })
