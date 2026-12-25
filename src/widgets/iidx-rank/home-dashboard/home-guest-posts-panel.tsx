'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { BOARD_PATHNAME } from '@entities/iidx-rank/board/board-page'
import { useBoardPosts } from '@entities/iidx-rank/board/board.query'
import { DashboardPostRow } from '@features/iidx-rank/dashboard-activity/dashboard-post-row'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { FittedRowList } from '@features/iidx-rank/fitted-row-list/fitted-row-list'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_BOARD_PAGE, DASHBOARD_FITTED_LIST_CLASS_NAME, DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/iidx-rank/constants/dashboard'
import { EmptyState } from '@shared/ui/empty-state'
import { SectionMoreLink } from '@shared/ui/section-more-link'

type HomeGuestPostsPanelProps = {
    kind: 'notices' | 'posts'
}

const PANEL_MESSAGE_KEYS = {
    notices: { title: 'board.noticesHeading', empty: 'home.noticesEmpty' },
    posts: { title: 'home.recentPostsTitle', empty: 'board.listEmptyTitle' },
} as const

export const HomeGuestPostsPanel: FC<HomeGuestPostsPanelProps> = ({ kind }) => {
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useBoardPosts(DASHBOARD_BOARD_PAGE)
    const title = t(PANEL_MESSAGE_KEYS[kind].title)

    return (
        <DashboardQueryPanel
            title={title}
            className={DASHBOARD_WIDE_PANEL_CLASS_NAME}
            contentClassName='p-0'
            end={
                <SectionMoreLink
                    variant='cell'
                    linkComponent={Link}
                    href={BOARD_PATHNAME}
                    label={t('home.viewAll')}
                    ariaLabel={t('home.viewAllName', { name: title })}
                />
            }
            data={data?.[kind]}
            isError={isError}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            errorMessage={t('board.listLoadErrorTitle')}
            loadingLabel={t('board.listLoading')}
            empty={data?.[kind].length === 0 && <EmptyState size='inline' title={t(PANEL_MESSAGE_KEYS[kind].empty)} />}>
            {(posts) => (
                <FittedRowList label={title} items={posts} className={DASHBOARD_FITTED_LIST_CLASS_NAME}>
                    {(post, isInert) => (
                        <DashboardPostRow key={post.id} post={post} authorName={kind === 'posts' ? post.author.name : undefined} isInert={isInert} />
                    )}
                </FittedRowList>
            )}
        </DashboardQueryPanel>
    )
}
