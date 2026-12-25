'use client'

import { Lock, Pencil, Trash2 } from 'lucide-react'
import { type FC, use, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Marker } from '@sharpening/core/components/marker'
import {
    adminDeleteCommentAction,
    adminHideCommentAction,
    deleteCommentAction,
    updateCommentAction,
} from '@entities/post-comment/post-comment.action'
import { COMMENT_MAX_LENGTH, type CommentRecord, type CommentUpdateRequest } from '@entities/post-comment/post-comment.schema'
import { CommentCountContext } from '@features/blog/comment-count/comment-count-context.client'
import { CommentSecretField } from '@features/blog/comment/comment-secret-field'
import { CommentForm } from '@features/comment/comment-form'
import { CommentItem } from '@features/comment/comment-item'
import { CommentManageMenu } from '@features/comment/comment-manage-menu.client'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { UserAvatar } from '@shared/ui/user-avatar'
import { COMMENT_EDIT_FORM_LABELS, COMMENT_TOAST, toCommentErrorMessage } from '@widgets/blog/comment/comment.constant'

export type CommentRowProps = {
    comment: CommentRecord
    viewer: { id: string; isAdmin: boolean } | null
}

const MASKED_COMMENT_TEXT = '비밀글입니다.'

/**
 * One comment with the actions of its reader. Pass `viewer` only with a list that was loaded for that person.
 */
export const CommentRow: FC<CommentRowProps> = ({ comment, viewer }) => {
    const editButtonRef = useRef<HTMLButtonElement>(null)
    const [isEditing, setIsEditing] = useState(false)
    const [isSecretChecked, setIsSecretChecked] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { commentId, postId, userName } = comment
    const isMine = viewer?.id === comment.userId
    const canManage = viewer !== null && viewer.isAdmin && !isMine
    const isSecret = comment.isSecret ?? comment.isHide
    const isMasked = comment.isMasked ?? (comment.isHide && comment.comment === '')
    const isAuthor = comment.isAuthor ?? comment.userId === OWNER_USER_ID
    const isEdited = comment.updatedAt !== comment.createdAt
    const isFormShown = isMine && isEditing

    const { changeCount } = use(CommentCountContext)
    const editFormRef = useFocusHandoff(() => () => editButtonRef.current)
    const mutationOptions = { toErrorMessage: toCommentErrorMessage, invalidate: [QUERY_KEY.VIEWER.COMMENTS(postId)] }

    const updateMutation = useToastMutation({
        ...mutationOptions,
        mutationFn: async (input: CommentUpdateRequest) =>
            unwrapActionResult(await runServerAction(() => updateCommentAction(commentId, postId, input))),
        successMessage: COMMENT_TOAST.UPDATED,
        onSuccess: () => setIsEditing(false),
    })

    const hideMutation = useToastMutation({
        ...mutationOptions,
        mutationFn: async () => unwrapActionResult(await runServerAction(() => adminHideCommentAction(commentId, postId, true))),
        successMessage: COMMENT_TOAST.UPDATED,
    })

    const deleteMutation = useToastMutation({
        ...mutationOptions,
        mutationFn: async () => {
            if (isMine) {
                unwrapActionResult(await runServerAction(() => deleteCommentAction(commentId, postId)))
                return
            }

            unwrapActionResult(await runServerAction(() => adminDeleteCommentAction(commentId, postId)))
        },
        successMessage: COMMENT_TOAST.DELETED,
        onSuccess: () => changeCount(-1),
    })

    const handleEdit = () => {
        setIsSecretChecked(isSecret)
        setIsEditing(true)
    }

    const handleUpdate = async (body: string) => {
        const isSecretChanged = isSecretChecked !== isSecret
        const isTextSent = body !== comment.comment || !isSecretChanged
        const input = { ...(isTextSent && { comment: body }), ...(isSecretChanged && { isHide: isSecretChecked }) }
        const [result] = await Promise.allSettled([updateMutation.mutateAsync(input)])
        return result.status === 'fulfilled'
    }

    const handleConfirmDelete = async () => {
        await Promise.allSettled([deleteMutation.mutateAsync()])
    }

    const renderActions = () => {
        if (canManage)
            return (
                <CommentManageMenu
                    labels={{ trigger: `${userName} 님의 댓글 관리`, heading: '관리', makeSecret: '비밀로 전환', delete: '삭제' }}
                    isSecret={comment.isHide}
                    isBusy={hideMutation.isPending}
                    onMakeSecret={() => hideMutation.mutate()}
                    onRequestDelete={() => setIsDeleteOpen(true)}
                />
            )
        if (!isMine || isFormShown) return null

        return (
            <>
                <Button ref={editButtonRef} type='button' variant='ghost' size='icon-xs' aria-label='댓글 수정' onClick={handleEdit}>
                    <Pencil aria-hidden='true' />
                </Button>
                <Button type='button' variant='ghost' size='icon-xs' aria-label='댓글 삭제' onClick={() => setIsDeleteOpen(true)}>
                    <Trash2 aria-hidden='true' />
                </Button>
            </>
        )
    }

    const shownText = isMasked ? MASKED_COMMENT_TEXT : comment.comment

    return (
        <>
            <CommentItem
                avatar={<UserAvatar name={userName} avatarUrl={comment.userImage} />}
                author={userName}
                badges={
                    <>
                        {isAuthor ? <Marker tone='neutral' label='작성자' /> : null}
                        {comment.isHide ? (
                            <Badge variant='outline'>
                                <Lock aria-hidden='true' />
                                비밀
                            </Badge>
                        ) : null}
                    </>
                }
                timestamp={
                    <>
                        <Timestamp value={comment.createdAt} />
                        {isEdited ? (
                            <>
                                <span aria-hidden='true'>·</span>
                                <span>수정됨</span>
                            </>
                        ) : null}
                    </>
                }
                actions={renderActions()}
                isMuted={isMasked}>
                {isFormShown ? (
                    <div ref={editFormRef}>
                        <CommentForm
                            id={`comment-${commentId}-edit-body`}
                            labels={COMMENT_EDIT_FORM_LABELS}
                            maxLength={COMMENT_MAX_LENGTH}
                            defaultValue={comment.comment}
                            isAutoFocused
                            className='min-h-0 p-0'
                            options={(isSubmitting) => (
                                <CommentSecretField checked={isSecretChecked} disabled={isSubmitting} onCheckedChange={setIsSecretChecked} />
                            )}
                            onSubmit={handleUpdate}
                            onCancel={() => setIsEditing(false)}
                        />
                    </div>
                ) : (
                    shownText
                )}
            </CommentItem>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title='댓글 삭제'
                description={`${isMine ? '이 댓글' : `${userName} 님의 댓글`}을 삭제하시겠습니까? 삭제한 댓글은 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleConfirmDelete}
            />
        </>
    )
}
