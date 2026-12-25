'use client'

import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { getBoardErrorKey } from '@entities/iidx-rank/board/board-error'
import { BOARD_POST_KIND, type Post } from '@entities/iidx-rank/board/board.dto'
import { useBoardPost, useUpdatePost } from '@entities/iidx-rank/board/board.query'
import { Link, useRouter } from '@shared/i18n/navigation'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { EmptyState } from '@shared/ui/empty-state'
import { SignInPrompt } from '@widgets/iidx-rank/auth/sign-in-prompt'
import { BoardEditorSkeleton } from '@widgets/iidx-rank/board-editor/board-editor-skeleton'
import { BoardPostForm } from '@widgets/iidx-rank/board-editor/board-post-form'

type BoardPostEditProps = { initialPost: Post; initialUserId: string | null }

export const BoardPostEdit: FC<BoardPostEditProps> = ({ initialPost, initialUserId }) => {
    const t = useTranslations()
    const router = useRouter()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const { data: cachedPost } = useBoardPost(initialPost.id)
    const updatePost = useUpdatePost(initialPost.id)
    const post = cachedPost && cachedPost.updatedAt >= initialPost.updatedAt ? cachedPost : initialPost
    const postPath = `/board/${post.id}`

    if (!isAligned) return <BoardEditorSkeleton />
    if (viewerId === null) return <SignInPrompt title={t('board.signInTitle')} description={t('board.signInDescription')} />

    if (!post.canEdit) {
        return (
            <EmptyState
                icon={<Lock />}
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
            submitError={updatePost.error ? t(getBoardErrorKey(getApiErrorCode(updatePost.error)) ?? 'board.postUpdateError') : undefined}
            submitLabel={t('board.postUpdateSubmit')}
            cancelHref={postPath}
            onSubmit={async ({ title, content }) => {
                await updatePost.mutateAsync({ title, content })
                router.push(postPath)
            }}
        />
    )
}
