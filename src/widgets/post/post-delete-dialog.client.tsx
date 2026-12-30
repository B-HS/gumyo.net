'use client'

import type { FC } from 'react'
import { deletePostAction } from '@entities/post/post.action'
import { callServerAction } from '@shared/api/action-result'
import { getErrorMessage } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { ConfirmDialog, type ConfirmDialogProps } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { POST_ERROR_MESSAGE } from '@widgets/post/post-error-message.constant'

type PostDeleteDialogProps = {
    postId: number
    commentCount: number
    onDeleted: () => void
} & (
    Pick<Extract<ConfirmDialogProps, { trigger: unknown }>, 'trigger'> | Pick<Extract<ConfirmDialogProps, { open: boolean }>, 'open' | 'onOpenChange'>
)

const ERROR_FALLBACK = '포스트를 삭제하지 못했습니다. 잠시 뒤 다시 시도해 주세요'

/** Asks before a post is deleted with its comments, and says why it could not be deleted. `onDeleted` runs before the message, so that a guard for unsaved input can be lifted first. */
export const PostDeleteDialog: FC<PostDeleteDialogProps> = ({ postId, commentCount, onDeleted, ...control }) => {
    const deletePost = useToastMutation({
        mutationFn: () => callServerAction(() => deletePostAction(postId)),
        successMessage: '포스트가 삭제되었습니다',
        toErrorMessage: (error) => getErrorMessage(error, POST_ERROR_MESSAGE, ERROR_FALLBACK),
        onSuccess: onDeleted,
    })

    const handleConfirm = async () => {
        await Promise.allSettled([deletePost.mutateAsync()])
    }

    return (
        <ConfirmDialog
            {...control}
            title='글 삭제'
            description={
                <>
                    {commentCount > 0 ? (
                        <>
                            이 글과 댓글 <span className='font-mono tabular-nums'>{formatCount(commentCount)}</span>개가 삭제됩니다.
                        </>
                    ) : (
                        '이 글이 삭제됩니다.'
                    )}{' '}
                    삭제한 글은 되돌릴 수 없습니다.
                </>
            }
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='삭제 중'
            onConfirm={handleConfirm}
        />
    )
}
