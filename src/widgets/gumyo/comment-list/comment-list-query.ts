import { z } from 'zod'
import { booleanParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

export const COMMENT_LIST_PATH = '/admin/blog/comments'

const POST_ID_MAX = 2_147_483_647

const postIdParam = z.string().transform(Number).pipe(z.number().int().positive().max(POST_ID_MAX)).optional().catch(undefined)

/** Conditions in the address of the comment list. `isHide` covers both what a moderator hid and what its author keeps secret. */
export const commentListSchema = z.object({ q: textParam, postId: postIdParam, userId: textParam, isHide: booleanParam, page: pageParam })

export type CommentListAddress = z.output<typeof commentListSchema>
