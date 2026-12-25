'use client'

import { CheckCheck, PenLine } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { BOARD_PATHNAME } from '@entities/iidx-rank/board/board-page'
import type { MyPostComment } from '@entities/iidx-rank/board/board.dto'
import { useMyBoardActivity } from '@entities/iidx-rank/board/board.query'
import { saveCommentsSeen, useCommentsSeen } from '@entities/iidx-rank/dashboard/comments-seen.client'
import { isCommentUnseen, markAllCommentsSeen, markCommentsSeen } from '@entities/iidx-rank/dashboard/comments-seen.dto'
import { DashboardCommentRow } from '@features/iidx-rank/dashboard-activity/dashboard-comment-row'
import { DashboardPostRow } from '@features/iidx-rank/dashboard-activity/dashboard-post-row'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { FittedRowList } from '@features/iidx-rank/fitted-row-list/fitted-row-list'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_FITTED_LIST_CLASS_NAME, DASHBOARD_SPLIT_CLASS_NAME, DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/iidx-rank/constants/dashboard'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'
import { HomeBoardSection } from '@widgets/iidx-rank/home-dashboard/home-board-section'

type HomeBoardPanelProps = {
    userId: string
}

const BOARD_WRITE_PATHNAME = `${BOARD_PATHNAME}/new`
const BAR_ICON_CLASS_NAME = 'size-3'

export const HomeBoardPanel: FC<HomeBoardPanelProps> = ({ userId }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useMyBoardActivity(true)
    const seen = useCommentsSeen(userId)
    const markAllRef = useFocusHandoff(() => () => contentRef.current)
    const title = t('home.boardTitle')
    const comments = data?.comments ?? []
    const newCommentIds = comments.filter((comment) => isCommentUnseen(seen, comment)).map(({ id }) => id)
    const handleOpenComment = ({ postId }: MyPostComment) =>
        saveCommentsSeen(
            userId,
            markCommentsSeen(
                seen,
                comments.filter((comment) => comment.postId === postId),
            ),
        )

    return (
        <DashboardQueryPanel
            title={title}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='p-0'
            meta={
                newCommentIds.length > 0 && (
                    <Badge variant='default' className='shrink-0'>
                        {t('home.newComments', { count: newCommentIds.length })}
                    </Badge>
                )
            }
            end={
                <>
                    {newCommentIds.length > 0 ? (
                        <BarIconButton
                            ref={markAllRef}
                            label={t('home.markAllSeen')}
                            onClick={() => saveCommentsSeen(userId, markAllCommentsSeen(seen, comments))}>
                            <CheckCheck aria-hidden='true' className={BAR_ICON_CLASS_NAME} />
                        </BarIconButton>
                    ) : null}
                    <BarIconButton label={t('board.write')} href={BOARD_WRITE_PATHNAME} linkComponent={Link}>
                        <PenLine aria-hidden='true' className={BAR_ICON_CLASS_NAME} />
                    </BarIconButton>
                    <SectionMoreLink
                        variant='cell'
                        linkComponent={Link}
                        href={BOARD_PATHNAME}
                        label={t('home.viewAll')}
                        ariaLabel={t('home.viewAllName', { name: title })}
                    />
                </>
            }
            data={data}
            isError={isError}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            errorMessage={t('home.boardLoadError')}
            loadingLabel={t('home.boardLoading')}>
            {({ posts }) => (
                <div ref={contentRef} tabIndex={-1} className='@container/split flex min-h-0 min-w-0 flex-1 flex-col outline-none'>
                    <div className={DASHBOARD_SPLIT_CLASS_NAME}>
                        <HomeBoardSection title={t('home.myPostsTitle')} size='minor'>
                            {posts.length === 0 ? (
                                <EmptyState
                                    size='inline'
                                    title={t('home.myPostsEmpty')}
                                    action={
                                        <Button asChild variant='outline' size='sm'>
                                            <Link href={BOARD_WRITE_PATHNAME}>
                                                <PenLine aria-hidden='true' />
                                                {t('board.write')}
                                            </Link>
                                        </Button>
                                    }
                                />
                            ) : (
                                <FittedRowList label={t('home.myPostsTitle')} items={posts} className={DASHBOARD_FITTED_LIST_CLASS_NAME}>
                                    {(post, isInert) => <DashboardPostRow key={post.id} post={post} isInert={isInert} />}
                                </FittedRowList>
                            )}
                        </HomeBoardSection>
                        <HomeBoardSection title={t('home.myCommentsTitle')} size='major'>
                            {comments.length === 0 ? (
                                <EmptyState size='inline' title={t('home.myCommentsEmpty')} />
                            ) : (
                                <FittedRowList label={t('home.myCommentsTitle')} items={comments} className={DASHBOARD_FITTED_LIST_CLASS_NAME}>
                                    {(comment, isInert) => (
                                        <DashboardCommentRow
                                            key={comment.id}
                                            comment={comment}
                                            isNew={newCommentIds.includes(comment.id)}
                                            isInert={isInert}
                                            onOpen={handleOpenComment}
                                        />
                                    )}
                                </FittedRowList>
                            )}
                        </HomeBoardSection>
                    </div>
                </div>
            )}
        </DashboardQueryPanel>
    )
}
