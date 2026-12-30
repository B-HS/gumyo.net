'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { playerLeaderboardQueryOptions } from '@entities/rbms/leaderboard/leaderboard.query-options'
import {
    DEFAULT_PLAYER_SORT,
    type LeaderboardPlayer,
    PLAYER_SORTS,
    type PlayerLeaderboardParams,
} from '@entities/rbms/leaderboard/leaderboard.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { DanBadgeList } from '@features/rbms/dan/dan-badge-list'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { PageContent } from '@features/rbms/page-content/page-content'
import { RowLink } from '@features/rbms/row-link/row-link'
import { ScratchAutoToggle } from '@features/rbms/scratch-auto/scratch-auto-toggle'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import type { Locale } from '@shared/i18n/locale'
import { getPathname, Link } from '@shared/i18n/navigation'
import { getPageOffset } from '@shared/lib/pagination'
import { getPlayerPath } from '@shared/rbms/constants/route'
import { formatRating } from '@shared/rbms/lib/format'
import { BarStrip } from '@shared/ui/bar-strip'
import { EmptyState } from '@shared/ui/empty-state'
import { FilterBar } from '@shared/ui/filter-bar'
import { formatCount } from '@shared/ui/format-count'
import { OptionSelect } from '@shared/ui/option-select'
import { PageNav } from '@shared/ui/page-nav'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { createLeaderboardHref } from '@widgets/rbms/leaderboards/leaderboard-address'

type PlayerLeaderboardProps = { params: PlayerLeaderboardParams }

const FIRST_PAGE = 1
const PODIUM_SIZE = 3
const MISSING = '—'

export const PlayerLeaderboard: FC<PlayerLeaderboardProps> = ({ params }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('browse.leaderboard')
    const tRoute = useTranslations('pages.route.leaderboards')
    const tUi = useTranslations('ui')
    const locale = useLocale() as Locale
    const { isPending: isNavigating, navigate } = useSearchNavigation()
    const { data, isError, refetch } = useQuery(playerLeaderboardQueryOptions(params))

    const rankOffset = getPageOffset(params.page, params.limit)
    const isFailed = isError && data === undefined

    const columns: DataTableColumn<LeaderboardPlayer>[] = [
        {
            key: 'rank',
            label: t('columns.rank'),
            width: 52,
            align: 'end',
            isMono: true,
            renderCell: (_row, index) => (
                <span className={cn(rankOffset + index < PODIUM_SIZE ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                    {rankOffset + index + 1}
                </span>
            ),
        },
        {
            key: 'name',
            label: t('columns.player'),
            isFlexible: true,
            renderCell: ({ id, name, dans }) => (
                <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
                    <RowLink href={getPlayerPath(id)} title={name} className='max-w-full truncate font-medium'>
                        {name}
                    </RowLink>
                    <DanBadgeList dans={dans} />
                </div>
            ),
        },
        {
            key: 'id',
            label: 'ID',
            width: 160,
            isMono: true,
            hideBelow: 'sm',
            renderCell: ({ id }) => <span className='block max-w-40 truncate'>{id}</span>,
        },
        { key: 'rating', label: t('columns.rating'), width: 84, align: 'end', isMono: true, renderCell: ({ rating }) => formatRating(rating) },
        {
            key: 'cleared_charts',
            label: t('columns.cleared'),
            width: 72,
            align: 'end',
            isMono: true,
            renderCell: ({ cleared_charts: count }) => formatCount(count),
        },
        {
            key: 'played_charts',
            label: t('columns.playedCharts'),
            width: 96,
            align: 'end',
            isMono: true,
            hideBelow: 'sm',
            renderCell: ({ played_charts: count }) => formatCount(count),
        },
        {
            key: 'total_plays',
            label: t('columns.totalPlays'),
            width: 96,
            align: 'end',
            isMono: true,
            hideBelow: 'sm',
            renderCell: ({ total_plays: count }) => formatCount(count),
        },
    ]

    const getSummary = () => {
        if (isFailed) return MISSING
        return data === undefined ? tUi('loading') : t('summaryPlayers', { count: data.pagination.total })
    }

    const openLeaderboard = (changes: Partial<PlayerLeaderboardParams>) =>
        navigate(getPathname({ href: createLeaderboardHref({ ...params, page: FIRST_PAGE, ...changes }), locale }))

    const renderResult = () => {
        if (isFailed) return <RbmsLoadError variant='page' title={t('loadError')} nextFocusRef={contentRef} onRetry={refetch} />
        if (data?.data.length === 0) return <EmptyState title={t('empty')} />

        return <DataTable label={data ? t('caption') : t('loading')} columns={columns} rows={data?.data} getRowKey={({ id }) => id} density='auto' />
    }

    return (
        <PageFrame
            title={tRoute('title')}
            description={tRoute('description')}
            scrollKey={JSON.stringify(params)}
            toolbar={
                <div role='group' aria-label={t('sortLabel')} aria-busy={isNavigating || undefined} className='shrink-0'>
                    <FilterBar className='max-sm:h-auto max-sm:flex-col'>
                        <BarStrip className='max-sm:h-9 sm:flex-1'>
                            <OptionSelect
                                variant='bar'
                                aria-label={t('sortLabel')}
                                options={PLAYER_SORTS.map((value) => ({ value, label: t(`sort.${value}`) }))}
                                value={params.sort}
                                defaultOption={DEFAULT_PLAYER_SORT}
                                onValueChange={(sort) => openLeaderboard({ sort })}
                                className='max-w-48'
                            />
                            <ScratchAutoToggle
                                isIncluded={params.include_scratch_auto}
                                onIncludedChange={(isIncluded) => openLeaderboard({ include_scratch_auto: isIncluded })}
                            />
                        </BarStrip>
                        <p className='flex shrink-0 items-center border-border px-3 text-2xs text-muted-foreground tabular-nums max-sm:h-8 max-sm:border-t sm:border-s'>
                            {getSummary()}
                        </p>
                    </FilterBar>
                </div>
            }
            bottom={
                data ? (
                    <PageNav
                        page={params.page}
                        totalPages={data.pagination.totalPages}
                        getHref={(page) => createLeaderboardHref({ ...params, page })}
                        linkComponent={Link}
                        labels={PAGE_NAV_TEXT[locale]}
                    />
                ) : null
            }>
            <PageContent ref={contentRef}>
                <RefreshRegion isRefreshing={isNavigating} className='flex flex-col bg-card'>
                    {renderResult()}
                </RefreshRegion>
                <SectionFootnote>{t('note')}</SectionFootnote>
            </PageContent>
        </PageFrame>
    )
}
