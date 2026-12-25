'use client'

import { Inbox } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { BOARD_PATHNAME, getBoardListPathname } from '@entities/iidx-rank/board/board-page'
import { useBoardPosts } from '@entities/iidx-rank/board/board.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { PageNav } from '@shared/ui/page-nav'
import { RowList } from '@shared/ui/row-list'
import { BoardListSkeleton } from '@widgets/iidx-rank/board-list/board-list-skeleton'
import { BoardPostListItem } from '@widgets/iidx-rank/board-list/board-post-list-item'
import { BoardWriteButton } from '@widgets/iidx-rank/board-list/board-write-button'

type BoardListProps = {
    page: number
    initialUserId: string | null
}

const FIRST_PAGE = 1
const NOTICES_HEADING_ID = 'board-notices-heading'
const POSTS_HEADING_ID = 'board-posts-heading'

export const BoardList: FC<BoardListProps> = ({ page, initialUserId }) => {
    const t = useTranslations()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const { data, isError, isFetching, refetch } = useBoardPosts(page)

    const activeViewerId = isAligned ? viewerId : null
    const postList = isAligned ? data : undefined
    const hasLoadError = isAligned && !postList && isError
    const isBeyondFirstPage = page > FIRST_PAGE

    return (
        <PageFrame
            title={t('navigation.board')}
            end={<BoardWriteButton isSignedIn={activeViewerId !== null} />}
            scrollKey={String(page)}
            bottom={
                postList ? (
                    <PageNav
                        page={page}
                        totalPages={postList.pagination.totalPages}
                        getHref={getBoardListPathname}
                        linkComponent={Link}
                        labels={{
                            nav: t('board.postsPaginationLabel'),
                            previous: t('board.paginationPrevious'),
                            previousShort: t('board.paginationPreviousShort'),
                            next: t('board.paginationNext'),
                            nextShort: t('ui.next'),
                            page: t.raw('board.paginationPage'),
                        }}
                    />
                ) : null
            }>
            {hasLoadError ? (
                <LoadError
                    variant='page'
                    title={t('board.listLoadErrorTitle')}
                    description={t('board.loadErrorDescription')}
                    retryLabel={t('common.retry')}
                    isRetrying={isFetching}
                    onRetry={() => refetch()}
                />
            ) : null}
            {!postList && !hasLoadError ? <BoardListSkeleton /> : null}
            {postList && postList.notices.length > 0 ? (
                <section aria-labelledby={NOTICES_HEADING_ID}>
                    <h2 id={NOTICES_HEADING_ID} className='sr-only'>
                        {t('board.noticesHeading')}
                    </h2>
                    <RowList className='@container/ledger'>
                        {postList.notices.map((notice) => (
                            <BoardPostListItem key={notice.id} post={notice} viewerId={activeViewerId} />
                        ))}
                    </RowList>
                </section>
            ) : null}
            {postList && postList.posts.length > 0 ? (
                <section aria-labelledby={POSTS_HEADING_ID}>
                    <h2 id={POSTS_HEADING_ID} className='sr-only'>
                        {t('board.postsHeading')}
                    </h2>
                    <RowList className='@container/ledger'>
                        {postList.posts.map((post) => (
                            <BoardPostListItem key={post.id} post={post} viewerId={activeViewerId} />
                        ))}
                    </RowList>
                </section>
            ) : null}
            {postList && postList.posts.length === 0 ? (
                <EmptyState
                    icon={<Inbox />}
                    title={t(isBeyondFirstPage ? 'board.pageEmptyTitle' : 'board.listEmptyTitle')}
                    description={t(isBeyondFirstPage ? 'board.pageEmptyDescription' : 'board.listEmptyDescription')}
                    action={
                        isBeyondFirstPage ? (
                            <Button variant='outline' size='sm' asChild>
                                <Link href={BOARD_PATHNAME}>{t('board.firstPage')}</Link>
                            </Button>
                        ) : undefined
                    }
                />
            ) : null}
        </PageFrame>
    )
}
