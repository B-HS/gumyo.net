import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { type FC, Suspense } from 'react'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { BOARD_RICH_TEXT_POLICY } from '@entities/iidx-rank/board/board-rich-text-policy'
import { BOARD_COMMENTS_PAGE_PARAM, BOARD_POST_TITLE_MAX_LENGTH, type Post } from '@entities/iidx-rank/board/board.dto'
import { boardCommentsQueryOptions, boardPostQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import { getBoardCommentList, getBoardPost, getPublicBoardPost } from '@entities/iidx-rank/board/board.server'
import { getRichTextSummary } from '@entities/iidx-rank/board/rich-text-summary'
import { COMMENT_COMPOSER_CLASS } from '@features/comment/comment-layout.constant'
import { CommentSection } from '@features/comment/comment-section'
import { BoardPostJsonLd } from '@features/iidx-rank/json-ld/board-post-json-ld'
import { RichTextContent } from '@features/rich-text/rich-text-content'
import { IIDX_RANK_OG_IMAGE } from '@shared/iidx-rank/constants/og-image'
import { SEO_DESCRIPTION_MAX_LENGTH } from '@shared/iidx-rank/constants/seo'
import { parsePageParam } from '@shared/lib/pagination'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import type { RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import { createPageMetadata, NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getAbsoluteUrl } from '@shared/lib/seo/localized-url'
import { truncateText } from '@shared/lib/truncate-text'
import { getQueryClient } from '@shared/query/query-client'
import { ActionAlert } from '@shared/ui/action-alert'
import { BoardComments } from '@widgets/iidx-rank/board-post/board-comments'
import { BoardPost } from '@widgets/iidx-rank/board-post/board-post'

type BoardPostRouteProps = Pick<PageProps<'/sites/iidx-rank/[locale]/board/[postId]'>, 'params' | 'searchParams'>

type CommentsBoundaryProps = Pick<BoardPostRouteProps, 'searchParams'> & {
    post: Post
    content: RichTextDocument | null
    viewerId: string | null
}

const FIRST_PAGE = 1
const ELLIPSIS = '…'

const readContent = (post: Post) => {
    const content = parseRichTextDocument(post.content, BOARD_RICH_TEXT_POLICY)
    return content.ok ? content.document : null
}

const CommentsBoundary: FC<CommentsBoundaryProps> = async ({ post, content, viewerId, searchParams }) => {
    const page = parsePageParam((await searchParams)[BOARD_COMMENTS_PAGE_PARAM]) ?? FIRST_PAGE
    const comments = await getBoardCommentList(post.id, page)
    const queryClient = getQueryClient()
    if (comments) queryClient.setQueryData(boardCommentsQueryOptions(post.id, page).queryKey, comments)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <BoardPostJsonLd post={post} content={content} comments={comments?.comments ?? []} />
            <BoardComments postId={post.id} viewerId={viewerId} />
        </HydrationBoundary>
    )
}

const BoardPostPage: FC<BoardPostRouteProps> = async ({ params, searchParams }) => {
    const [{ postId }, session, t] = await Promise.all([params, readSession(), getTranslations('board')])
    const post = await getBoardPost(postId)
    if (!post) notFound()

    const viewerId = session?.user.id ?? null
    const content = readContent(post)
    const queryClient = getQueryClient()
    queryClient.setQueryData(boardPostQueryOptions(post.id).queryKey, post)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <BoardPost
                postId={post.id}
                initialUserId={viewerId}
                comments={
                    <Suspense
                        fallback={
                            <CommentSection
                                className='flex-1'
                                title={t('commentsHeading')}
                                loadingLabel={t('commentsLoading')}
                                state='loading'
                                form={<div className={COMMENT_COMPOSER_CLASS} />}
                            />
                        }>
                        <CommentsBoundary post={post} content={content} viewerId={viewerId} searchParams={searchParams} />
                    </Suspense>
                }>
                {content ? (
                    <RichTextContent content={content} policy={BOARD_RICH_TEXT_POLICY} />
                ) : (
                    <ActionAlert variant='destructive' icon={<TriangleAlert />} description={t('contentUnavailable')} />
                )}
            </BoardPost>
        </HydrationBoundary>
    )
}

export const generateMetadata = async ({ params }: Pick<BoardPostRouteProps, 'params'>) => {
    const [{ postId }, locale, t] = await Promise.all([params, getLocale(), getTranslations()])
    const post = await getPublicBoardPost(postId)
    if (!post) return { title: t('navigation.board'), robots: NO_INDEX_FOLLOW_ROBOTS }

    const { text, imageSource } = getRichTextSummary(readContent(post))

    return createPageMetadata('iidx-rank', {
        locale,
        path: getBoardPostPathname(post.id),
        title: truncateText(post.title, BOARD_POST_TITLE_MAX_LENGTH),
        description:
            truncateText(text, SEO_DESCRIPTION_MAX_LENGTH, { ellipsis: ELLIPSIS }) || t('seo.postFallbackDescription', { author: post.author.name }),
        openGraph: { type: 'article', publishedTime: post.createdAt, modifiedTime: post.updatedAt },
        image: imageSource === null ? IIDX_RANK_OG_IMAGE : { url: getAbsoluteUrl('iidx-rank', imageSource) },
    })
}

export default BoardPostPage
