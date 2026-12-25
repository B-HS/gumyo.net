import { z } from 'zod'
import { createEnumParam, pageParam, SORT_ORDERS } from '@shared/gumyo/lib/list-query'

export const POST_LIST_PATH = '/admin/blog/posts'

export const POST_KEYWORD_MAX_LENGTH = 100

export const POST_STATUS_FILTERS = ['published', 'scheduled', 'draft', 'hidden', 'revising'] as const

const HUB_ID_MAX = 2_147_483_647

const idParam = z.string().transform(Number).pipe(z.number().int().positive().max(HUB_ID_MAX)).optional().catch(undefined)

/** Conditions in the address of the post list. An address without `status` shows the posts of every status. */
export const postListSchema = z.object({
    q: z.string().trim().min(1).max(POST_KEYWORD_MAX_LENGTH).optional().catch(undefined),
    status: createEnumParam(POST_STATUS_FILTERS),
    categoryId: idParam,
    tagId: idParam,
    isNotice: createEnumParam(['true', 'false']),
    sort: createEnumParam(['createdAt', 'publishedAt', 'updatedAt', 'views']),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

export type PostListAddress = z.output<typeof postListSchema>

/** Order that the hub uses when the address names none. Posts with a draft come by the time of the draft, which is no column. */
export const getDefaultPostSort = (status: PostListAddress['status']) => {
    if (status === 'revising') return undefined
    return { key: status === 'draft' ? 'updatedAt' : 'publishedAt', order: 'desc' } as const
}
