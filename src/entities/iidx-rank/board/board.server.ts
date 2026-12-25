import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { BOARD_RICH_TEXT_POLICY } from '@entities/iidx-rank/board/board-rich-text-policy'
import {
    BOARD_COMMENTS_PAGE_SIZE,
    BOARD_COMMENT_RATE_LIMIT_MAX,
    BOARD_POSTS_PAGE_SIZE,
    BOARD_POST_KIND,
    BOARD_POST_RATE_LIMIT_MAX,
    BOARD_RATE_LIMIT_WINDOW_MS,
    CommentCreateInputSchema,
    CommentListSchema,
    CommentSchema,
    MyBoardActivitySchema,
    PostCreateInputSchema,
    PostListSchema,
    PostSchema,
    PostUpdateInputSchema,
    type BoardPostKind,
    type CommentCreateInput,
    type PostCreateInput,
    type PostUpdateInput,
} from '@entities/iidx-rank/board/board.dto'
import {
    countComments,
    countGeneralPosts,
    countRecentComments,
    countRecentPosts,
    deleteComment,
    deletePost,
    insertComment,
    insertPost,
    readCommentRow,
    readCommentRows,
    readGeneralPostRows,
    readMyPostCommentRows,
    readMyPostRows,
    readNoticeRows,
    readPostAccessRow,
    readPostRow,
    readSitemapPostRows,
    updatePost,
} from '@entities/iidx-rank/board/board.storage'
import { getCommentExcerpt } from '@entities/iidx-rank/board/comment-excerpt'
import { ensureUserProfile, toUserSummary } from '@entities/iidx-rank/profile/user-summary.server'
import { toApiError } from '@shared/api/api-error'
import { SITEMAP_ENTITY_LIMIT, SITEMAP_REVALIDATE_SECONDS } from '@shared/constants/sitemap'
import { createCachedQuery } from '@shared/iidx-rank/server/create-cached-query'
import { canManageContent, isAdminViewer, isAuthor, type ContentViewer } from '@shared/lib/content-permission'
import { createPagination } from '@shared/lib/pagination'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { RICH_TEXT_IMAGE_ALT_MAX_LENGTH, RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'

export const getBoardViewer = async () => {
    const session = await getSession()

    return session ? { id: session.user.id, role: session.user.role } : null
}

export type BoardFailureReason = 'FORBIDDEN' | 'NOT_FOUND' | 'RATE_LIMITED' | 'INVALID_CONTENT'

type PostSummaryRow = Awaited<ReturnType<typeof readNoticeRows>>[number]
type PostRow = NonNullable<Awaited<ReturnType<typeof readPostRow>>>
type CommentRow = NonNullable<Awaited<ReturnType<typeof readCommentRow>>>

const failure = <Reason extends BoardFailureReason>(reason: Reason) => ({ ok: false as const, reason })

const runBoardQuery = async <Data>(load: () => Promise<Data>) => {
    try {
        return await load()
    } catch (error) {
        unstable_rethrow(error)
        throw toApiError(error)
    }
}

const canEditPost = (viewer: ContentViewer | null, post: { authorId: string; kind: BoardPostKind }) =>
    post.kind === BOARD_POST_KIND.NOTICE ? isAdminViewer(viewer) : isAuthor(viewer, post.authorId)

const canDeletePost = (viewer: ContentViewer | null, post: { authorId: string; kind: BoardPostKind }) =>
    post.kind === BOARD_POST_KIND.NOTICE ? isAdminViewer(viewer) : canManageContent(viewer, post.authorId)

const hasLongImageAlt = ({ type, attrs, content = [] }: RichTextDocument): boolean =>
    (type === RICH_TEXT_NODE_TYPE.IMAGE && typeof attrs?.alt === 'string' && attrs.alt.length > RICH_TEXT_IMAGE_ALT_MAX_LENGTH) ||
    content.some(hasLongImageAlt)

const parsePostContent = (content: unknown) => {
    const parsed = parseRichTextDocument(content, BOARD_RICH_TEXT_POLICY)

    return parsed.ok && !hasLongImageAlt(parsed.document) ? JSON.stringify(parsed.document) : null
}

const getRateLimitWindowStart = () => new Date(Date.now() - BOARD_RATE_LIMIT_WINDOW_MS).toISOString()

const toPostSummary = (row: PostSummaryRow) => ({ ...row, author: toUserSummary(row.author) })

const toPost = (viewer: ContentViewer | null, row: PostRow) => {
    const content: unknown = JSON.parse(row.content)

    return PostSchema.parse({
        ...toPostSummary(row),
        content,
        canEdit: canEditPost(viewer, row),
        canDelete: canDeletePost(viewer, row),
    })
}

const toComment = (viewer: ContentViewer | null, row: CommentRow) => ({
    ...row,
    author: toUserSummary(row.author),
    canDelete: canManageContent(viewer, row.authorId),
})

export const getBoardPostList = async (viewer: ContentViewer | null, page: number) => {
    const viewerId = viewer?.id ?? null
    const [notices, posts, total] = await runBoardQuery(() =>
        Promise.all([readNoticeRows(), readGeneralPostRows(viewerId, page), countGeneralPosts(viewerId)]),
    )

    return PostListSchema.parse({
        notices: notices.map(toPostSummary),
        posts: posts.map(toPostSummary),
        pagination: createPagination({ page, limit: BOARD_POSTS_PAGE_SIZE, total }),
    })
}

export const getBoardPost = async (viewer: ContentViewer | null, postId: string) => {
    const row = await runBoardQuery(() => readPostRow(postId))

    return row ? toPost(viewer, row) : null
}

export const getBoardCommentList = async (viewer: ContentViewer | null, postId: string, page: number) => {
    const viewerId = viewer?.id ?? null

    if (!(await runBoardQuery(() => readPostAccessRow(postId)))) return null

    const [comments, total] = await runBoardQuery(() => Promise.all([readCommentRows(postId, viewerId, page), countComments(postId, viewerId)]))

    return CommentListSchema.parse({
        comments: comments.map((comment) => toComment(viewer, comment)),
        pagination: createPagination({ page, limit: BOARD_COMMENTS_PAGE_SIZE, total }),
    })
}

export const getMyBoardActivity = async (viewer: ContentViewer) => {
    const [posts, comments] = await runBoardQuery(() => Promise.all([readMyPostRows(viewer.id), readMyPostCommentRows(viewer.id)]))

    return MyBoardActivitySchema.parse({
        posts: posts.map(toPostSummary),
        comments: comments.map(({ content, ...comment }) => ({
            ...comment,
            author: toUserSummary(comment.author),
            excerpt: getCommentExcerpt(content),
        })),
    })
}

export const publishBoardPost = async (viewer: ContentViewer, input: PostCreateInput) => {
    const { kind, title, content } = PostCreateInputSchema.parse(input)

    if (kind === BOARD_POST_KIND.NOTICE && !isAdminViewer(viewer)) return failure('FORBIDDEN')

    const storedContent = parsePostContent(content)

    if (storedContent === null) return failure('INVALID_CONTENT')
    if ((await countRecentPosts(viewer.id, getRateLimitWindowStart())) >= BOARD_POST_RATE_LIMIT_MAX) return failure('RATE_LIMITED')

    await ensureUserProfile(viewer.id)

    const id = crypto.randomUUID()
    const timestamp = new Date().toISOString()

    await insertPost({
        id,
        authorId: viewer.id,
        kind,
        title,
        content: storedContent,
        createdAt: timestamp,
        updatedAt: timestamp,
    })

    const row = await readPostRow(id)

    return row ? { ok: true as const, post: toPost(viewer, row) } : failure('NOT_FOUND')
}

export const reviseBoardPost = async (viewer: ContentViewer, postId: string, input: PostUpdateInput) => {
    const { title, content } = PostUpdateInputSchema.parse(input)
    const existing = await readPostAccessRow(postId)

    if (!existing) return failure('NOT_FOUND')
    if (!canEditPost(viewer, existing)) return failure('FORBIDDEN')

    const storedContent = parsePostContent(content)

    if (storedContent === null) return failure('INVALID_CONTENT')

    await updatePost(postId, { title, content: storedContent, updatedAt: new Date().toISOString() })

    const row = await readPostRow(postId)

    return row ? { ok: true as const, post: toPost(viewer, row) } : failure('NOT_FOUND')
}

export const removeBoardPost = async (viewer: ContentViewer, postId: string) => {
    const existing = await readPostAccessRow(postId)

    if (!existing) return failure('NOT_FOUND')
    if (!canDeletePost(viewer, existing)) return failure('FORBIDDEN')

    return (await deletePost(postId)) ? { ok: true as const } : failure('NOT_FOUND')
}

export const addBoardComment = async (viewer: ContentViewer, postId: string, input: CommentCreateInput) => {
    const { content } = CommentCreateInputSchema.parse(input)

    if ((await countRecentComments(viewer.id, getRateLimitWindowStart())) >= BOARD_COMMENT_RATE_LIMIT_MAX) return failure('RATE_LIMITED')

    await ensureUserProfile(viewer.id)

    const id = crypto.randomUUID()

    if (!(await insertComment({ id, postId, authorId: viewer.id, content, createdAt: new Date().toISOString() }))) return failure('NOT_FOUND')

    const row = await readCommentRow(id)

    return row ? { ok: true as const, comment: CommentSchema.parse(toComment(viewer, row)) } : failure('NOT_FOUND')
}

export const removeBoardComment = async (viewer: ContentViewer, commentId: string) => {
    const existing = await readCommentRow(commentId)

    if (!existing) return failure('NOT_FOUND')
    if (!canManageContent(viewer, existing.authorId)) return failure('FORBIDDEN')

    return (await deleteComment(commentId)) ? { ok: true as const } : failure('NOT_FOUND')
}

const readCachedSitemapPosts = createCachedQuery('sitemap-posts', () => readSitemapPostRows(SITEMAP_ENTITY_LIMIT), {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
})

export const getSitemapPosts = () => runBoardQuery(readCachedSitemapPosts)
