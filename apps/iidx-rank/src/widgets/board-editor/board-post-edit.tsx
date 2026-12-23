'use client'
import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { useViewerIdentity } from '@entities/auth/use-viewer-identity'
import { getBoardErrorKey } from '@entities/board/board-error'
import { BOARD_POST_KIND } from '@entities/board/board.dto'
import { useBoardPost, useUpdatePost } from '@entities/board/board.query'
import { Link, useRouter } from '@shared/i18n/navigation'
import { getApiErrorCode } from '@shared/lib/api-client'
import { BoardEditorSkeleton } from '@widgets/board-editor/board-editor-skeleton'
import { BoardPostForm } from '@widgets/board-editor/board-post-form'
import { BoardSignInPrompt } from '@widgets/board-editor/board-sign-in-prompt'

type BoardPostEditProps = {
    postId: string
    initialUserId: string | null
}

export const BoardPostEdit: FC<BoardPostEditProps> = ({ postId, initialUserId }) => {
    const t = useTranslations()
    const router = useRouter()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const postQuery = useBoardPost(postId)
    const updatePost = useUpdatePost(postId)
    const post = postQuery.data
    const postPath = `/board/${postId}`

    if (!isAligned) return <BoardEditorSkeleton />
    if (viewerId === null) return <BoardSignInPrompt />

    if (!post && postQuery.isError) {
        return (
            <Empty
                className='min-h-64 flex-1 bg-transparent'
                title={t('board.postLoadErrorTitle')}
                description={t('board.loadErrorDescription')}
                action={
                    <Button variant='outline' size='sm' disabled={postQuery.isFetching} onClick={() => void postQuery.refetch()}>
                        {t('common.retry')}
                    </Button>
                }
            />
        )
    }

    if (!post) return <BoardEditorSkeleton />

    if (!post.canEdit) {
        return (
            <Empty
                className='min-h-64 flex-1 bg-transparent'
                title={t('board.editForbiddenTitle')}
                description={t('board.editForbiddenDescription')}
                action={
                    <Button variant='outline' size='sm' asChild>
                        <Link href={postPath}>{t('board.backToPost')}</Link>
                    </Button>
                }
            />
        )
    }

    return (
        <BoardPostForm
            defaultValues={{ kind: post.kind, title: post.title, content: post.content }}
            kindField={post.kind === BOARD_POST_KIND.NOTICE ? 'readOnly' : 'hidden'}
            isSubmitting={updatePost.isPending || updatePost.isSuccess}
            isSaved={updatePost.isSuccess}
            errorMessage={updatePost.error ? t(getBoardErrorKey(getApiErrorCode(updatePost.error)) ?? 'board.postUpdateError') : undefined}
            submitLabel={t('board.postUpdateSubmit')}
            submittingLabel={t('board.postSubmitting')}
            cancelHref={postPath}
            onSubmit={({ title, content }) => updatePost.mutate({ title, content }, { onSuccess: () => router.push(postPath) })}
        />
    )
}
