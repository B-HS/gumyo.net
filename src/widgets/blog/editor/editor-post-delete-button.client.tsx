'use client'

import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { deletePostAction } from '@entities/post/post.action'
import { EDITOR_TOAST } from '@features/blog/editor/editor.constant'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { runServerAction } from '@shared/api/action-result'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'

type EditorPostDeleteButtonProps = { postId: number }

export const EditorPostDeleteButton: FC<EditorPostDeleteButtonProps> = ({ postId }) => {
    const router = useRouter()
    const { operation, commentCount, markDeleted } = useEditorSession()

    const handleDelete = async () => {
        const result = await runServerAction(() => deletePostAction(postId))

        if (!result.success) {
            toast.error(EDITOR_TOAST.DELETE_FAILED)
            return
        }

        markDeleted()
        toast.success(EDITOR_TOAST.DELETED)
        router.replace(ARTICLE_LIST_PATH)
    }

    return (
        <ConfirmDialog
            trigger={
                <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    data-slot='editor-post-delete'
                    disabled={operation !== null}
                    className='self-start'>
                    <Trash2 aria-hidden='true' />글 삭제
                </Button>
            }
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
                    삭제한 뒤에는 되돌릴 수 없습니다.
                </>
            }
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='삭제 중'
            onConfirm={handleDelete}
        />
    )
}
