'use client'

import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { adminHideCommentAction } from '@entities/post-comment/post-comment.action'
import type { AdminCommentRecord } from '@entities/post-comment/post-comment.schema'
import { CommentManageMenu } from '@features/comment/comment-manage-menu.client'
import { callServerAction } from '@shared/api/action-result'
import { isNotFoundError } from '@shared/api/api-error'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { getAuthorName, SECRET_NOTE } from '@widgets/gumyo/comment-list/comment-label'

type CommentRowMenuProps = { comment: AdminCommentRecord; onRequestDelete: () => void }

export const CommentRowMenu: FC<CommentRowMenuProps> = ({ comment, onRequestDelete }) => {
    const { commentId, postId, isModerated } = comment

    const router = useRouter()
    const { mutate: setHidden, isPending } = useConsoleMutation({
        mutationFn: async (isHide: boolean) => {
            try {
                const result = await callServerAction(() => adminHideCommentAction(commentId, postId, isHide))
                return { isRequestedHidden: isHide, isStillHidden: result.isHide }
            } catch (error) {
                if (isNotFoundError(error)) router.refresh()
                throw error
            }
        },
        successMessage: ({ isRequestedHidden, isStillHidden }) => {
            if (isRequestedHidden) return '댓글을 숨겼습니다.'
            return isStillHidden ? `숨김을 풀었습니다. ${SECRET_NOTE}` : '숨김을 풀었습니다.'
        },
        toErrorMessage: (error) => getConsoleErrorMessage(error, '댓글의 숨김을 바꾸지 못했습니다.'),
    })

    return (
        <CommentManageMenu
            isSecret={isModerated}
            isBusy={isPending}
            labels={{
                trigger: `${getAuthorName(comment)}의 댓글 ${commentId} 관리`,
                heading: '관리',
                makeSecret: '숨기기',
                makePublic: '숨김 풀기',
                delete: '삭제',
            }}
            onMakeSecret={() => setHidden(true)}
            onMakePublic={() => setHidden(false)}
            onRequestDelete={onRequestDelete}
        />
    )
}
