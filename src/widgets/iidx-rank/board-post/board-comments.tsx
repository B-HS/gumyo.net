'use client'

import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useAuthorBlock } from '@entities/iidx-rank/block/use-author-block'
import { getBoardErrorKey } from '@entities/iidx-rank/board/board-error'
import { BOARD_COMMENT_MAX_LENGTH, BOARD_COMMENTS_PAGE_PARAM } from '@entities/iidx-rank/board/board.dto'
import { useBoardComments, useCreateComment, useDeleteComment } from '@entities/iidx-rank/board/board.query'
import { CommentForm } from '@features/comment/comment-form'
import { CommentSection } from '@features/comment/comment-section'
import { CommentSignInPrompt } from '@features/comment/comment-sign-in-prompt'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { parsePageParam } from '@shared/lib/pagination'
import { updateSearchParams } from '@shared/lib/search-params'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { PageNav } from '@shared/ui/page-nav'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'
import { BoardCommentItem } from '@widgets/iidx-rank/board-post/board-comment-item'

export type BoardCommentsProps = { postId: string; viewerId: string | null }

const FIRST_PAGE = 1
const COMMENT_FIELD_ID = 'board-comment-content'

const showPage = (page: number, method: 'pushState' | 'replaceState') =>
    updateSearchParams({ [BOARD_COMMENTS_PAGE_PARAM]: page > FIRST_PAGE ? page : null }, method)

export const BoardComments: FC<BoardCommentsProps> = ({ postId, viewerId }) => {
    const sectionRef = useRef<HTMLDivElement>(null)

    const t = useTranslations()
    const page = parsePageParam(useSearchParams().get(BOARD_COMMENTS_PAGE_PARAM)) ?? FIRST_PAGE
    const commentsQuery = useBoardComments(postId, page)
    const createComment = useCreateComment(postId)
    const deleteComment = useDeleteComment()
    const { canBlock, block } = useAuthorBlock(viewerId)
    const commentList = commentsQuery.data
    const isPageEmpty = commentList !== undefined && commentList.comments.length === 0 && commentList.pagination.total > 0

    const getState = () => {
        if (!commentList) return commentsQuery.isError ? 'error' : 'loading'
        return commentList.comments.length === 0 ? 'empty' : 'ready'
    }

    const getSubmitError = () =>
        createComment.error ? t(getBoardErrorKey(getApiErrorCode(createComment.error)) ?? 'board.commentCreateError') : undefined

    const handleCreate = async (content: string) => {
        const [result] = await Promise.allSettled([createComment.mutateAsync({ content })])
        if (result.status === 'rejected') return false

        showPage(FIRST_PAGE, 'replaceState')
        return true
    }

    const handleDelete = async (commentId: string) => {
        const isLastOnPage = commentList?.comments.length === 1
        const [result] = await Promise.allSettled([deleteComment.mutateAsync(commentId)])
        if (result.status === 'rejected') return false

        if (isLastOnPage) showPage(page - 1, 'replaceState')
        return true
    }

    const renderForm = () => {
        if (viewerId === null)
            return (
                <CommentSignInPrompt
                    title={t('board.commentSignInPrompt')}
                    action={
                        <AuthDialog>
                            <Button type='button' variant='outline' size='sm'>
                                {t('navigation.signIn')}
                            </Button>
                        </AuthDialog>
                    }
                />
            )

        return (
            <CommentForm
                id={COMMENT_FIELD_ID}
                maxLength={BOARD_COMMENT_MAX_LENGTH}
                submitError={getSubmitError()}
                labels={{
                    field: t('board.commentFormLabel'),
                    placeholder: t('board.commentPlaceholder'),
                    submit: t('board.commentSubmit'),
                    submitting: t('board.commentSubmitting'),
                    required: t('board.commentRequired'),
                    tooLong: t.raw('board.commentTooLong'),
                    count: t('board.commentLength'),
                }}
                onSubmit={handleCreate}
            />
        )
    }

    return (
        <div ref={sectionRef} tabIndex={-1} className='flex min-w-0 flex-1 flex-col outline-none'>
            <CommentSection
                className='flex-1'
                title={t('board.commentsHeading')}
                count={commentList?.pagination.total}
                loadingLabel={t('board.commentsLoading')}
                state={getState()}
                form={renderForm()}
                error={
                    <LoadError
                        title={t('board.commentsLoadError')}
                        description={t('common.retryLater')}
                        retryLabel={t('common.retry')}
                        busyLabel={t('ui.loading')}
                        isRetrying={commentsQuery.isFetching}
                        nextFocusRef={sectionRef}
                        onRetry={commentsQuery.refetch}
                    />
                }
                empty={
                    <EmptyState
                        size='section'
                        className='flex-1'
                        title={isPageEmpty ? t('board.commentsPageEmpty') : t('board.commentsEmpty')}
                        description={isPageEmpty ? undefined : t('board.commentsEmptyDescription')}
                        action={
                            isPageEmpty ? (
                                <Button type='button' variant='outline' size='sm' onClick={() => showPage(FIRST_PAGE, 'pushState')}>
                                    {t('board.firstPage')}
                                </Button>
                            ) : undefined
                        }
                    />
                }
                footer={
                    commentList ? (
                        <PageNav
                            placement='section'
                            page={page}
                            totalPages={commentList.pagination.totalPages}
                            onPageChange={(targetPage) => showPage(targetPage, 'pushState')}
                            labels={{
                                nav: t('board.commentsPaginationLabel'),
                                previous: t('board.paginationPrevious'),
                                previousShort: t('board.paginationPreviousShort'),
                                next: t('board.paginationNext'),
                                nextShort: t('ui.next'),
                                page: t.raw('board.paginationPage'),
                            }}
                        />
                    ) : null
                }>
                {commentList?.comments.map((comment) => (
                    <BoardCommentItem
                        key={comment.id}
                        comment={comment}
                        onBlock={canBlock(comment.author) ? () => block(comment.author.handle) : undefined}
                        onDelete={viewerId !== null && comment.canDelete ? () => handleDelete(comment.id) : undefined}
                    />
                ))}
            </CommentSection>
        </div>
    )
}
