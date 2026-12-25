'use client'

import { useQuery } from '@tanstack/react-query'
import { MessageSquareOff } from 'lucide-react'
import { type FC, use, useRef, useState } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { createCommentAction } from '@entities/post-comment/post-comment.action'
import { viewerCommentsQueryOptions } from '@entities/post-comment/post-comment.client'
import { COMMENT_MAX_LENGTH, type CommentRecord } from '@entities/post-comment/post-comment.schema'
import { CommentCountContext } from '@features/blog/comment-count/comment-count-context.client'
import { CommentComposerPlaceholder } from '@features/blog/comment/comment-composer-placeholder'
import { CommentSecretField } from '@features/blog/comment/comment-secret-field'
import { CommentForm } from '@features/comment/comment-form'
import { CommentSection } from '@features/comment/comment-section'
import { CommentSignInPrompt } from '@features/comment/comment-sign-in-prompt'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { CommentRow } from '@widgets/blog/comment/comment-row.client'
import { CommentSignInLink } from '@widgets/blog/comment/comment-sign-in-link.client'
import { COMMENT_FORM_LABELS, COMMENT_SECTION_ID, COMMENT_TOAST, toCommentErrorMessage } from '@widgets/blog/comment/comment.constant'

export type PostCommentSectionProps = {
    postId: number
    serverComments: readonly CommentRecord[]
    isClosed: boolean
    className?: string
}

/**
 * Comments of a post. The public list from the server is shown first and is replaced by the list of the person who signed in.
 */
export const PostCommentSection: FC<PostCommentSectionProps> = ({ postId, serverComments, isClosed, className }) => {
    const composerRef = useRef<HTMLDivElement>(null)
    const [isSecretChecked, setIsSecretChecked] = useState(false)

    const { changeCount, replaceCount } = use(CommentCountContext)
    const viewer = useViewer()
    const isSignedIn = viewer.user !== null
    const viewerQuery = useQuery({ ...viewerCommentsQueryOptions(postId), enabled: isSignedIn })
    const viewerComments = isSignedIn ? viewerQuery.data : undefined
    const hasLoadFailed = isSignedIn && (viewerQuery.isError || (viewerComments === undefined && viewerQuery.errorUpdateCount > 0))
    const comments = viewerComments ?? serverComments
    const commentViewer = viewer.user && viewerComments ? { id: viewer.user.id, isAdmin: viewer.status === 'admin' } : null

    const createMutation = useToastMutation({
        mutationFn: async (comment: string) =>
            unwrapActionResult(await runServerAction(() => createCommentAction({ postId, comment, isHide: isSecretChecked }))),
        invalidate: [QUERY_KEY.VIEWER.COMMENTS(postId)],
        successMessage: COMMENT_TOAST.CREATED,
        toErrorMessage: toCommentErrorMessage,
        onSuccess: ({ commentCount }) => {
            setIsSecretChecked(false)
            if (commentCount === undefined) changeCount(1)
            else replaceCount(commentCount)
        },
    })

    const handleCreate = async (body: string) => {
        const [result] = await Promise.allSettled([createMutation.mutateAsync(body)])
        return result.status === 'fulfilled'
    }

    const renderComposer = () => {
        if (isClosed)
            return (
                <div data-slot='comment-closed' className='p-4'>
                    <ActionAlert
                        variant='default'
                        icon={<MessageSquareOff />}
                        title='댓글이 닫힌 글입니다'
                        description='새 댓글은 쓸 수 없고, 지금까지 남은 댓글만 볼 수 있습니다.'
                    />
                </div>
            )
        if (viewer.status === 'pending') return <CommentComposerPlaceholder />
        if (viewer.status === 'guest')
            return (
                <CommentSignInPrompt
                    title='댓글을 쓰려면 로그인하세요'
                    description='GitHub 계정으로 로그인하면 이름과 프로필 이미지만 댓글에 보입니다.'
                    action={<CommentSignInLink callbackPath={`${createArticlePath(postId)}#${COMMENT_SECTION_ID}`} />}
                />
            )

        return (
            <CommentForm
                id='comment-create-body'
                labels={COMMENT_FORM_LABELS}
                maxLength={COMMENT_MAX_LENGTH}
                options={(isSubmitting) => (
                    <CommentSecretField checked={isSecretChecked} disabled={isSubmitting} onCheckedChange={setIsSecretChecked} />
                )}
                onSubmit={handleCreate}
            />
        )
    }

    return (
        <CommentSection
            id={COMMENT_SECTION_ID}
            eyebrow='COMMENTS'
            title='댓글'
            count={comments.length}
            countUnit='개'
            state={comments.length === 0 ? 'empty' : 'ready'}
            loadingLabel='댓글을 불러오는 중'
            empty={
                <EmptyState
                    size='section'
                    title='아직 댓글이 없습니다'
                    description={isClosed ? '댓글이 닫힌 글입니다.' : '첫 댓글을 남겨 주세요.'}
                    className='flex-1'
                />
            }
            form={
                <>
                    <div ref={composerRef} tabIndex={-1} className='outline-none'>
                        {renderComposer()}
                    </div>
                    {hasLoadFailed ? (
                        <LoadError
                            title='내 댓글을 확인하지 못했습니다'
                            description={
                                viewerComments
                                    ? '보이는 댓글이 최신이 아닐 수 있습니다.'
                                    : '지금은 공개된 댓글만 보입니다. 다시 불러와야 댓글을 고치거나 지울 수 있습니다.'
                            }
                            retryLabel='다시 시도'
                            busyLabel='불러오는 중'
                            isRetrying={viewerQuery.isFetching}
                            nextFocusRef={composerRef}
                            onRetry={() => viewerQuery.refetch()}
                            className='border-t border-border'
                        />
                    ) : null}
                </>
            }
            className={className}>
            {comments.map((comment) => (
                <CommentRow key={comment.commentId} comment={comment} viewer={commentViewer} />
            ))}
        </CommentSection>
    )
}
