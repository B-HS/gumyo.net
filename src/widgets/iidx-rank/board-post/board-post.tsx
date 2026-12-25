'use client'

import { Ellipsis, PenLine } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, ReactNode } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { useAuthorBlock } from '@entities/iidx-rank/block/use-author-block'
import { BOARD_PATHNAME, getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { BOARD_POST_KIND, type Post } from '@entities/iidx-rank/board/board.dto'
import { useBoardPost, useDeletePost } from '@entities/iidx-rank/board/board.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { PostHeader } from '@features/board/post-header'
import { Link, useRouter } from '@shared/i18n/navigation'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { UserIdentity } from '@shared/ui/user-identity'
import { BoardAuthorName } from '@widgets/iidx-rank/board-post/board-author-name'
import { BoardManageMenu } from '@widgets/iidx-rank/board-post/board-manage-menu'
import { BoardPostSkeleton } from '@widgets/iidx-rank/board-post/board-post-skeleton'

export type BoardPostProps = PropsWithChildren<{
    postId: string
    initialUserId: string | null
    comments: ReactNode
}>

/**
 * Post screen. The server draws the body as `children` and the comments. The title, author and permissions follow the cached post.
 */
export const BoardPost: FC<BoardPostProps> = ({ postId, initialUserId, comments, children }) => {
    const t = useTranslations()
    const router = useRouter()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const { canBlock, block } = useAuthorBlock(viewerId)
    const postQuery = useBoardPost(postId)
    const deletePost = useDeletePost()
    const post = isAligned ? postQuery.data : undefined

    const handleDelete = async () => {
        const [result] = await Promise.allSettled([deletePost.mutateAsync(postId)])
        if (result.status === 'rejected') return false

        router.push(BOARD_PATHNAME)
        return true
    }

    const renderActions = ({ author, canEdit, canDelete }: Post) => (
        <>
            <BoardManageMenu
                authorName={author.name}
                deleteLabel={t('board.postDelete')}
                deleteTitle={t('board.postDeleteConfirmTitle')}
                onBlock={canBlock(author) ? () => block(author.handle) : undefined}
                onDelete={viewerId !== null && canDelete ? handleDelete : undefined}
                trigger={
                    <BarIconButton label={t('board.postMenu')} isWide>
                        <Ellipsis aria-hidden='true' />
                    </BarIconButton>
                }
            />
            {viewerId !== null && canEdit ? (
                <BarButton
                    label={t('board.edit')}
                    icon={<PenLine />}
                    href={`${getBoardPostPathname(postId)}/edit`}
                    linkComponent={Link}
                    isCollapsible
                />
            ) : null}
        </>
    )

    const renderContent = () => {
        if (isAligned && !post && postQuery.isError)
            return (
                <LoadError
                    variant='page'
                    title={t('board.postLoadErrorTitle')}
                    description={t('board.loadErrorDescription')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={postQuery.isFetching}
                    onRetry={postQuery.refetch}
                />
            )
        if (!post) return <BoardPostSkeleton />

        return (
            <article className='flex min-w-0 flex-1 flex-col gap-px bg-border'>
                <PostHeader
                    title={post.title}
                    badges={post.kind === BOARD_POST_KIND.NOTICE ? <Marker tone='signal' label={t('board.noticeBadge')} /> : null}
                    author={
                        <UserIdentity
                            name={post.author.name}
                            avatarUrl={post.author.avatarUrl}
                            title={<BoardAuthorName author={post.author} />}
                            description={<Timestamp value={post.createdAt} />}
                        />
                    }
                    facts={
                        post.updatedAt === post.createdAt ? null : (
                            <span>
                                {t('board.editedAt')} <Timestamp value={post.updatedAt} />
                            </span>
                        )
                    }
                />
                <div className='min-w-0 bg-card p-4 sm:p-6'>{children}</div>
                {comments}
            </article>
        )
    }

    return (
        <PageFrame
            back={{ href: BOARD_PATHNAME, label: t('board.backToList') }}
            trail={
                <PageBarTrail
                    label={t('navigation.breadcrumb')}
                    items={[{ label: t('navigation.board'), href: BOARD_PATHNAME }]}
                    linkComponent={Link}
                />
            }
            linkComponent={Link}
            end={post ? renderActions(post) : null}>
            {renderContent()}
        </PageFrame>
    )
}
