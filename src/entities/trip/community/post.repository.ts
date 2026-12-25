import 'server-only'
import { and, asc, count, desc, eq, isNotNull, isNull, like, notInArray, sql, type SQL } from 'drizzle-orm'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import type { Board, Post, PostAuthor, PostDetail, PostListItem, PostPage, PostTripLink } from '@entities/trip/community/community.type'
import type { PostCreateValues, PostUpdateValues } from '@entities/trip/community/community.validate'
import { ApiError } from '@shared/api/api-error'
import { SITEMAP_ENTITY_LIMIT } from '@shared/constants/sitemap'
import { clampPage, createPagination, getPageOffset } from '@shared/lib/pagination'
import { omitDisallowedRichText, parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import { EMPTY_RICH_TEXT_DOCUMENT, getRichTextPlainText, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { truncateText } from '@shared/lib/truncate-text'
import { PAGE_SIZE, POST_EXCERPT_MAX_LENGTH, type BoardKind } from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { user } from '@shared/trip/server/db/schema/auth'
import { tripBoard, tripPost, tripUserBlock } from '@shared/trip/server/db/schema/community'
import { trip } from '@shared/trip/server/db/schema/trip'

type PostListRow = {
    post: Pick<Post, 'id' | 'title' | 'excerpt' | 'tripId' | 'viewCount' | 'likeCount' | 'commentCount' | 'acceptedCommentId' | 'createdAt'>
    board: Pick<Board, 'key' | 'kind'>
    author: PostAuthor
}

const NOT_FOUND_MESSAGE = {
    BOARD: 'error.boardNotFound',
    POST: 'error.postNotFound',
} as const satisfies Record<string, MessageKey>
const LIKE_SPECIAL_PATTERN = /[\\%_]/g

const POST_COLUMNS = {
    id: tripPost.id,
    title: tripPost.title,
    excerpt: tripPost.excerpt,
    tripId: tripPost.tripId,
    viewCount: tripPost.viewCount,
    likeCount: tripPost.likeCount,
    commentCount: tripPost.commentCount,
    acceptedCommentId: tripPost.acceptedCommentId,
    createdAt: tripPost.createdAt,
}
const AUTHOR_COLUMNS = { id: user.id, name: user.name, username: user.username, image: user.image }

const escapeLikeTerm = (value: string) => value.replace(LIKE_SPECIAL_PATTERN, (match) => `\\${match}`)

const createExcerpt = (body: RichTextDocument) => truncateText(getRichTextPlainText(body), POST_EXCERPT_MAX_LENGTH)

const readStoredBody = (body: RichTextDocument) => {
    const stored = parseRichTextDocument(body, COMMUNITY_RICH_TEXT_POLICY)
    if (stored.ok) return stored.document

    const allowed = parseRichTextDocument(omitDisallowedRichText(body, COMMUNITY_RICH_TEXT_POLICY), COMMUNITY_RICH_TEXT_POLICY)
    return allowed.ok ? allowed.document : EMPTY_RICH_TEXT_DOCUMENT
}

const toPostListItem = ({ post, board, author }: PostListRow): PostListItem => {
    const { acceptedCommentId, createdAt, ...fields } = post

    return {
        ...fields,
        boardKey: board.key,
        boardKind: board.kind,
        author,
        hasAcceptedComment: acceptedCommentId !== null,
        createdAt: createdAt.toISOString(),
    }
}

const toPostTripLink = (link: PostTripLink | null) => (link === null || link.isPublic ? link : { ...link, shareSlug: null })

/** The one condition for the posts a viewer may read: not deleted, and not written by someone the viewer blocked. */
export const visiblePostsCondition = (viewerId: string | null) =>
    and(
        isNull(tripPost.deletedAt),
        viewerId === null
            ? undefined
            : notInArray(
                  tripPost.authorId,
                  getDb().select({ blockedId: tripUserBlock.blockedId }).from(tripUserBlock).where(eq(tripUserBlock.blockerId, viewerId)),
              ),
    )

const selectPosts = (condition: SQL | undefined) =>
    getDb()
        .select({ post: POST_COLUMNS, board: { key: tripBoard.key, kind: tripBoard.kind }, author: AUTHOR_COLUMNS })
        .from(tripPost)
        .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
        .innerJoin(user, eq(tripPost.authorId, user.id))
        .where(condition)
        .orderBy(desc(tripPost.createdAt))

const countPosts = async (condition: SQL | undefined) => {
    const [row] = await getDb().select({ value: count() }).from(tripPost).innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id)).where(condition)

    return row?.value ?? 0
}

const findPostPageBy = async (condition: SQL | undefined, requestedPage: number): Promise<PostPage> => {
    const total = await readForRender(() => countPosts(condition))
    const { totalPages } = createPagination({ page: requestedPage, limit: PAGE_SIZE, total })
    const page = clampPage(requestedPage, totalPages)
    const rows = await readForRender(() => selectPosts(condition).limit(PAGE_SIZE).offset(getPageOffset(page, PAGE_SIZE)))

    return { data: rows.map(toPostListItem), pagination: createPagination({ page, limit: PAGE_SIZE, total }) }
}

export const findBoards = () => readForRender(() => getDb().select().from(tripBoard).orderBy(asc(tripBoard.sortOrder), asc(tripBoard.createdAt)))

export const findBoardByKey = async (key: string) => {
    const [board] = await readForRender(() => getDb().select().from(tripBoard).where(eq(tripBoard.key, key)).limit(1))

    return board ?? null
}

/** Lists the most recently updated posts for the sitemap. Deleted posts and posts of banned users are left out. */
export const findPublicPostsForSitemap = async () =>
    getDb()
        .select({ id: tripPost.id, boardKey: tripBoard.key, updatedAt: tripPost.updatedAt })
        .from(tripPost)
        .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
        .innerJoin(user, eq(tripPost.authorId, user.id))
        .where(and(visiblePostsCondition(null), eq(user.banned, false)))
        .orderBy(desc(tripPost.updatedAt))
        .limit(SITEMAP_ENTITY_LIMIT)

export const findPostPage = async ({ boardKey, page, q, viewerId = null }: { boardKey: string; page: number; q: string; viewerId?: string | null }) =>
    findPostPageBy(
        and(eq(tripBoard.key, boardKey), visiblePostsCondition(viewerId), q === '' ? undefined : like(tripPost.title, `%${escapeLikeTerm(q)}%`)),
        page,
    )

export const findPostsByAuthor = async (authorId: string, page: number, viewerId: string | null = null) =>
    findPostPageBy(and(eq(tripPost.authorId, authorId), visiblePostsCondition(viewerId)), page)

export const findLatestPostsByBoard = async (boardKey: string, limit: number, viewerId: string | null = null) => {
    const rows = await readForRender(() => selectPosts(and(eq(tripBoard.key, boardKey), visiblePostsCondition(viewerId))).limit(limit))

    return rows.map(toPostListItem)
}

export const findLatestPosts = async (limit: number, kind?: BoardKind, viewerId: string | null = null) => {
    const kindCondition = kind === undefined ? undefined : eq(tripBoard.kind, kind)
    const rows = await readForRender(() => selectPosts(and(visiblePostsCondition(viewerId), kindCondition)).limit(limit))

    return rows.map(toPostListItem)
}

/**
 * Reads one visible post with its board and linked trip. The address of a trip that is no longer public is left out,
 * and so are the images, videos and links of an old body that the policy no longer allows.
 */
export const findPostDetail = async (postId: string, viewerId: string | null = null): Promise<PostDetail | null> => {
    const [row] = await readForRender(() =>
        getDb()
            .select({
                post: { ...POST_COLUMNS, body: tripPost.body, updatedAt: tripPost.updatedAt },
                board: { key: tripBoard.key, name: tripBoard.name, kind: tripBoard.kind },
                author: AUTHOR_COLUMNS,
                trip: { id: trip.id, title: trip.title, shareSlug: trip.shareSlug, isPublic: trip.isPublic },
            })
            .from(tripPost)
            .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
            .innerJoin(user, eq(tripPost.authorId, user.id))
            .leftJoin(trip, eq(tripPost.tripId, trip.id))
            .where(and(eq(tripPost.id, postId), visiblePostsCondition(viewerId)))
            .limit(1),
    )
    if (!row) return null

    const { body, updatedAt, ...post } = row.post

    return {
        ...toPostListItem({ post, board: row.board, author: row.author }),
        body: readStoredBody(body),
        updatedAt: updatedAt.toISOString(),
        board: row.board,
        trip: toPostTripLink(row.trip),
    }
}

/** Finds the board of a post, deleted ones included, so that restoring a post can refresh its board. */
export const findBoardKeyByPostId = async (postId: string) => {
    const [row] = await getDb()
        .select({ boardKey: tripBoard.key })
        .from(tripPost)
        .innerJoin(tripBoard, eq(tripPost.boardId, tripBoard.id))
        .where(eq(tripPost.id, postId))
        .limit(1)

    return row?.boardKey ?? null
}

export const incrementPostView = async (postId: string) => {
    await readForRender(() =>
        getDb()
            .update(tripPost)
            .set({ viewCount: sql`${tripPost.viewCount} + 1` })
            .where(eq(tripPost.id, postId)),
    )
}

export const createPost = async (authorId: string, { boardKey, title, body, tripId }: PostCreateValues) => {
    const board = await findBoardByKey(boardKey)
    if (board === null) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.BOARD)

    const id = crypto.randomUUID()
    await getDb()
        .insert(tripPost)
        .values({ id, boardId: board.id, authorId, title, body, excerpt: createExcerpt(body), tripId })

    return { id }
}

export const updatePost = async (postId: string, { title, body, tripId }: PostUpdateValues) => {
    await getDb()
        .update(tripPost)
        .set({ title, body, excerpt: createExcerpt(body), tripId, updatedAt: new Date() })
        .where(eq(tripPost.id, postId))

    return { id: postId }
}

const setPostDeletedAt = async (postId: string, deletedAt: Date | null) => {
    const [result] = await getDb()
        .update(tripPost)
        .set({ deletedAt })
        .where(and(eq(tripPost.id, postId), deletedAt === null ? isNotNull(tripPost.deletedAt) : isNull(tripPost.deletedAt)))
    if (result.affectedRows === 0) throw new ApiError('NOT_FOUND', NOT_FOUND_MESSAGE.POST)

    return { id: postId }
}

export const deletePost = async (postId: string) => setPostDeletedAt(postId, new Date())

export const restorePost = async (postId: string) => setPostDeletedAt(postId, null)
