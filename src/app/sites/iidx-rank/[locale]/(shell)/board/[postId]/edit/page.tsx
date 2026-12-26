import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { boardPostQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import { getBoardPost } from '@entities/iidx-rank/board/board.server'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { BoardEditorFrame } from '@widgets/iidx-rank/board-editor/board-editor-frame'
import { BoardPostEdit } from '@widgets/iidx-rank/board-editor/board-post-edit'

type BoardPostEditPageProps = { params: Promise<{ postId: string }> }

const BoardPostEditPage: FC<BoardPostEditPageProps> = async ({ params }) => {
    const [{ postId }, session, t] = await Promise.all([params, readSession(), getTranslations('board')])
    const post = await getBoardPost(postId)
    if (!post) notFound()

    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(boardPostQueryOptions(post.id, async () => post))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <BoardEditorFrame title={t('editTitle')}>
                <BoardPostEdit initialPost={post} initialUserId={session?.user.id ?? null} />
            </BoardEditorFrame>
        </HydrationBoundary>
    )
}

export const generateMetadata = async () => {
    const t = await getTranslations('board')
    return { title: t('editTitle'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

export default BoardPostEditPage
