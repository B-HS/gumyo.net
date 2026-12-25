'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { getBoardErrorKey } from '@entities/iidx-rank/board/board-error'
import { BOARD_POST_KIND, type PostCreateInput } from '@entities/iidx-rank/board/board.dto'
import { useCreatePost } from '@entities/iidx-rank/board/board.query'
import { useRouter } from '@shared/i18n/navigation'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { EMPTY_RICH_TEXT_DOCUMENT } from '@shared/lib/rich-text/rich-text-document'
import { SignInPrompt } from '@widgets/iidx-rank/auth/sign-in-prompt'
import { BoardEditorSkeleton } from '@widgets/iidx-rank/board-editor/board-editor-skeleton'
import { BoardPostForm } from '@widgets/iidx-rank/board-editor/board-post-form'

type BoardPostCreateProps = { initialUserId: string | null; initialIsAdmin: boolean }

const EMPTY_POST: PostCreateInput = { kind: BOARD_POST_KIND.GENERAL, title: '', content: EMPTY_RICH_TEXT_DOCUMENT }

export const BoardPostCreate: FC<BoardPostCreateProps> = ({ initialUserId, initialIsAdmin }) => {
    const t = useTranslations()
    const router = useRouter()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const createPost = useCreatePost()

    if (!isAligned) return <BoardEditorSkeleton />
    if (viewerId === null) return <SignInPrompt title={t('board.signInTitle')} description={t('board.signInDescription')} />

    return (
        <BoardPostForm
            defaultValues={EMPTY_POST}
            kindField={initialIsAdmin ? 'select' : 'hidden'}
            submitError={createPost.error ? t(getBoardErrorKey(getApiErrorCode(createPost.error)) ?? 'board.postCreateError') : undefined}
            submitLabel={t('board.postSubmit')}
            cancelHref='/board'
            onSubmit={async (input) => {
                const { id } = await createPost.mutateAsync(input)
                router.push(`/board/${id}`)
            }}
        />
    )
}
