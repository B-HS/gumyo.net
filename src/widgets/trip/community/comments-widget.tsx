'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useAcceptComment, useComments, useCreateComment, useDeleteComment, useUpdateComment } from '@entities/trip/community/community.query'
import type { CommentView, PostDetailView } from '@entities/trip/community/community.type'
import { CommentForm } from '@features/comment/comment-form'
import { CommentSection } from '@features/comment/comment-section'
import { CommentSignInPrompt } from '@features/comment/comment-sign-in-prompt'
import type { CommentActionKind } from '@features/trip/comment/comment-context'
import { CommentList } from '@features/trip/comment/comment-list'
import { getCommentFormLabels } from '@features/trip/comment/get-comment-form-labels'
import { BlockUserDialog } from '@features/trip/report/block-user-dialog'
import { ReportDialog } from '@features/trip/report/report-dialog'
import { getPathname, Link, useRouter } from '@shared/i18n/navigation'
import type { ContentViewer } from '@shared/lib/content-permission'
import { createLoginHref } from '@shared/lib/login-path'
import { COMMENT_BODY_MAX_LENGTH } from '@shared/trip/constants/community'
import { BOARDS_PATH, LOGIN_PATH } from '@shared/trip/constants/route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'

export type CommentsWidgetProps = {
    post: Pick<PostDetailView, 'id' | 'author' | 'boardKey' | 'boardKind'>
    viewer: ContentViewer | null
}

type Overlay = { kind: CommentActionKind; comment: CommentView }

const COMMENT_FIELD_ID = 'comment-create'

const isDone = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

/**
 * Comments of one post. Call `prefetchComments` in the page, so that the first list comes from the server.
 */
export const CommentsWidget: FC<CommentsWidgetProps> = ({ post, viewer }) => {
    const sectionRef = useRef<HTMLDivElement>(null)
    const [overlay, setOverlay] = useState<Overlay | null>(null)
    const [isOverlayOpen, setIsOverlayOpen] = useState(false)
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const commentsQuery = useComments(post.id)
    const createComment = useCreateComment(post.id)
    const updateComment = useUpdateComment(post.id)
    const deleteComment = useDeleteComment(post.id)
    const acceptComment = useAcceptComment(post.id)

    const { data: comments } = commentsQuery
    const isOpen = (kind: CommentActionKind) => isOverlayOpen && overlay?.kind === kind

    const getState = () => {
        if (!comments) return commentsQuery.isError ? 'error' : 'loading'
        return comments.length === 0 ? 'empty' : 'ready'
    }

    const saveComment = (parentId: string | null, body: string) => isDone(createComment.mutateAsync({ parentId, body }))

    const openOverlay = (kind: CommentActionKind, comment: CommentView) => {
        setOverlay({ kind, comment })
        setIsOverlayOpen(true)
    }

    const handleCloseAutoFocus = (event: Event) => {
        const target = comments?.find(({ id }) => id === overlay?.comment.id)
        const hasOpener = target !== undefined && !target.isDeleted && !(overlay?.kind === 'accept' && target.isAccepted)
        if (hasOpener) return

        event.preventDefault()
        sectionRef.current?.focus({ preventScroll: true })
    }

    const renderForm = () => {
        if (viewer === null)
            return (
                <CommentSignInPrompt
                    title={t('community.comments.signedOut')}
                    description={t('community.comments.signInDescription')}
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <Link
                                href={createLoginHref(getPathname({ href: `${BOARDS_PATH}/${post.boardKey}/${post.id}`, locale }), {
                                    loginPath: LOGIN_PATH,
                                })}>
                                {t('common.actions.login')}
                            </Link>
                        </Button>
                    }
                />
            )

        return (
            <CommentForm
                id={COMMENT_FIELD_ID}
                maxLength={COMMENT_BODY_MAX_LENGTH}
                labels={getCommentFormLabels(t)}
                onSubmit={(body) => saveComment(null, body)}
            />
        )
    }

    const dialogProps = { onOpenChange: setIsOverlayOpen, onCloseAutoFocus: handleCloseAutoFocus }

    return (
        <div ref={sectionRef} tabIndex={-1} className='flex min-w-0 flex-col outline-none'>
            <CommentSection
                title={t('community.comments.title')}
                count={comments?.filter(({ isDeleted }) => !isDeleted).length}
                loadingLabel={t('community.comments.loading')}
                state={getState()}
                form={renderForm()}
                error={
                    <LoadError
                        title={t('community.comments.error')}
                        description={t('common.retryDescription')}
                        retryLabel={t('community.comments.retry')}
                        busyLabel={t('ui.loading')}
                        isRetrying={commentsQuery.isFetching}
                        nextFocusRef={sectionRef}
                        onRetry={commentsQuery.refetch}
                    />
                }
                empty={<EmptyState size='section' title={t('community.comments.empty')} description={t('community.comments.emptyDescription')} />}>
                {comments ? (
                    <CommentList
                        comments={comments}
                        post={{ authorId: post.author.id, boardKind: post.boardKind }}
                        viewer={viewer}
                        onAction={openOverlay}
                        onReply={saveComment}
                        onEdit={(commentId, body) => isDone(updateComment.mutateAsync({ commentId, body }))}
                    />
                ) : null}
            </CommentSection>
            {overlay ? (
                <>
                    <ConfirmDialog
                        {...dialogProps}
                        open={isOpen('delete')}
                        title={t('community.comments.deleteTitle')}
                        description={t('community.comments.deleteDescription')}
                        cancelLabel={t('community.comments.cancel')}
                        confirmLabel={t('community.comments.delete')}
                        pendingLabel={t('community.comments.deleting')}
                        onConfirm={() => isDone(deleteComment.mutateAsync(overlay.comment.id))}
                    />
                    <ConfirmDialog
                        {...dialogProps}
                        open={isOpen('accept')}
                        isDestructive={false}
                        title={t('community.comments.acceptTitle')}
                        description={t('community.comments.acceptDescription')}
                        cancelLabel={t('community.comments.cancel')}
                        confirmLabel={t('community.comments.accept')}
                        pendingLabel={t('community.comments.accepting')}
                        onConfirm={() => isDone(acceptComment.mutateAsync(overlay.comment.id))}
                    />
                    <BlockUserDialog
                        {...dialogProps}
                        open={isOpen('block')}
                        userId={overlay.comment.author.id}
                        refetchType={overlay.comment.author.id === post.author.id ? 'none' : 'active'}
                        onBlocked={() => router.refresh()}
                    />
                    <ReportDialog {...dialogProps} open={isOpen('report')} target={{ kind: 'comment', targetId: overlay.comment.id }} />
                </>
            ) : null}
        </div>
    )
}
