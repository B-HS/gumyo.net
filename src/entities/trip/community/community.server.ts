import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import {
    blockedUserListSchema,
    boardPreviewListSchema,
    boardSchema,
    commentListSchema,
    postDetailSchema,
    postLikeSchema,
    postPageSchema,
    reportPageSchema,
} from '@entities/trip/community/community.schema'
import type { PostDetail } from '@entities/trip/community/community.type'
import { postIdSchema } from '@entities/trip/community/community.validate'
import { savedRowSchema } from '@entities/trip/trip/trip.schema'
import { createApiDataSchema, createPathIdSchema } from '@shared/api/api-envelope'
import { toApiError } from '@shared/api/api-error'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { omitDisallowedRichText, parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import { EMPTY_RICH_TEXT_DOCUMENT, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { BOARD_KEY_MAX_LENGTH } from '@shared/trip/constants/community'
import { READ_TIMEOUT_MS, readPublicTripApiOrNull, readTripAsViewer, readTripAsViewerOrNull, requestTripChange } from '@shared/trip/server/hub'

const BOARD_PREVIEW_LIMIT = 5

const boardPathKeySchema = createPathIdSchema(BOARD_KEY_MAX_LENGTH)

const getPostPath = (postId: string) => `/posts/${encodeURIComponent(postId)}`

/** An older body can hold images, videos and links that the policy no longer allows. They are left out. */
const readStoredBody = (body: RichTextDocument) => {
    const stored = parseRichTextDocument(body, COMMUNITY_RICH_TEXT_POLICY)
    if (stored.ok) return stored.document

    const allowed = parseRichTextDocument(omitDisallowedRichText(body, COMMUNITY_RICH_TEXT_POLICY), COMMUNITY_RICH_TEXT_POLICY)
    return allowed.ok ? allowed.document : EMPTY_RICH_TEXT_DOCUMENT
}

export const getBoardByKey = cache(async (key: string) =>
    boardPathKeySchema.safeParse(key).success ? readPublicTripApiOrNull(`/boards/${encodeURIComponent(key)}`, boardSchema) : null,
)

/** Reads every board with its latest posts. Like all lists here, it leaves out the posts of users whom the visitor blocked. */
export const readBoardPreviews = () => readTripAsViewer('/boards', boardPreviewListSchema, { preview: BOARD_PREVIEW_LIMIT })

/** Reads the posts of a board that exists. A page past the end comes back as the last page. */
export const readPostPage = ({ boardKey, q, page }: { boardKey: string; q: string; page: number }) =>
    readTripAsViewer('/posts', postPageSchema, { board: boardKey, q, page })

/**
 * Reads a post with its board and linked trip. Resolves to `null` both for a post that does not exist and for one of a user whom the visitor blocked.
 * The metadata and the page of one request share the result.
 */
export const getPostDetail = cache(async (postId: string): Promise<PostDetail | null> => {
    if (!postIdSchema.safeParse(postId).success) return null
    const post = await readTripAsViewerOrNull(getPostPath(postId), postDetailSchema)
    return post && { ...post, body: readStoredBody(post.body) }
})

/** Counts a visit. The hub does not count the author. A failure is only logged, because the post can be read without it. */
export const countPostView = async (postId: string) => {
    try {
        await parseApiResponse(
            await requestTripChange(`${getPostPath(postId)}/view`, { method: 'POST', signal: AbortSignal.timeout(READ_TIMEOUT_MS) }),
            createApiDataSchema(savedRowSchema),
        )
    } catch (error) {
        unstable_rethrow(error)
        console.error(`[trip] 조회 수를 세지 못했다: ${toApiError(error).code}`)
    }
}

export const readComments = (postId: string) => readTripAsViewer(`${getPostPath(postId)}/comments`, commentListSchema)

export const readPostLike = (postId: string) => readTripAsViewer(`${getPostPath(postId)}/like`, postLikeSchema)

/** Reads the users whom the visitor blocked, newest block first. */
export const readBlockedUsers = () => readTripAsViewer('/me/blocks', blockedUserListSchema)

/** Only administrators may read the reports. */
export const readOpenReports = (page: number) => readTripAsViewer('/admin/reports', reportPageSchema, { page })
