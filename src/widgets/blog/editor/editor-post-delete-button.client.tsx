'use client'

import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { PostDeleteDialog } from '@widgets/post/post-delete-dialog.client'

type EditorPostDeleteButtonProps = { postId: number }

export const EditorPostDeleteButton: FC<EditorPostDeleteButtonProps> = ({ postId }) => {
    const router = useRouter()
    const { operation, commentCount, markDeleted } = useEditorSession()

    const handleDeleted = () => {
        markDeleted()
        router.replace(ARTICLE_LIST_PATH)
    }

    return (
        <PostDeleteDialog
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
            postId={postId}
            commentCount={commentCount}
            onDeleted={handleDeleted}
        />
    )
}
