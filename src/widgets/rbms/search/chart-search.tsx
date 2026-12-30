'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { chartSearchQueryOptions } from '@entities/rbms/chart/chart.query-options'
import type { ChartMeta, ChartSearchParams } from '@entities/rbms/chart/chart.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { PageContent } from '@features/rbms/page-content/page-content'
import { RowLink } from '@features/rbms/row-link/row-link'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import type { Locale } from '@shared/i18n/locale'
import { getPathname, Link } from '@shared/i18n/navigation'
import { getChartPath } from '@shared/rbms/constants/route'
import { formatBpmRange, formatChartTitle, formatHash } from '@shared/rbms/lib/format'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { PageNav } from '@shared/ui/page-nav'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { COLUMNS_PARAM, createChartSearchHref, OPTIONAL_COLUMNS, readColumns } from '@widgets/rbms/search/chart-search-address'
import { ChartSearchFilter } from '@widgets/rbms/search/chart-search-filter'

type ChartSearchProps = { params: ChartSearchParams }

const FIRST_PAGE = 1
const MISSING = '—'

const isOptional = (key: string) => OPTIONAL_COLUMNS.some((column) => column === key)

export const ChartSearch: FC<ChartSearchProps> = ({ params }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('browse.search')
    const tRoute = useTranslations('pages.route.search')
    const tShared = useTranslations('pages.shared')
    const locale = useLocale() as Locale
    const searchParams = useSearchParams()
    const { isPending: isNavigating, navigate } = useSearchNavigation()
    const { data, isError, refetch } = useQuery(chartSearchQueryOptions(params))

    const shownColumns = readColumns(searchParams.get(COLUMNS_PARAM))
    const columnLabels = { mode: t('columns.mode'), level: t('columns.level'), notes: t('columns.notes'), bpm: 'BPM', md5: 'MD5' }
    const hasFilter = params.q !== undefined || params.mode !== undefined || params.level !== undefined
    const total = data?.pagination.total ?? 0
    const isFailed = isError && data === undefined

    const allColumns: DataTableColumn<ChartMeta>[] = [
        {
            key: 'title',
            label: t('columns.title'),
            isFlexible: true,
            renderCell: (row) => (
                <RowLink href={getChartPath(row.sha256)} className='font-medium'>
                    {formatChartTitle(row, tShared('untitled'))}
                </RowLink>
            ),
        },
        {
            key: 'artist',
            label: t('columns.artist'),
            width: 160,
            hideBelow: 'sm',
            renderCell: ({ artist }) => <span className='block max-w-40 truncate'>{artist || MISSING}</span>,
        },
        { key: 'mode', label: columnLabels.mode, width: 96, hideBelow: 'md', renderCell: ({ mode }) => mode },
        { key: 'level', label: columnLabels.level, width: 64, align: 'end', isMono: true, renderCell: ({ level }) => level ?? MISSING },
        {
            key: 'notes',
            label: columnLabels.notes,
            width: 96,
            align: 'end',
            isMono: true,
            hideBelow: 'sm',
            renderCell: ({ notes }) => formatCount(notes),
        },
        {
            key: 'bpm',
            label: columnLabels.bpm,
            width: 96,
            align: 'end',
            isMono: true,
            hideBelow: 'md',
            renderCell: ({ minbpm, maxbpm }) => formatBpmRange(minbpm, maxbpm),
        },
        { key: 'md5', label: columnLabels.md5, width: 112, isMono: true, hideBelow: 'md', renderCell: ({ md5 }) => formatHash(md5) },
    ]

    const getSummary = () => {
        if (isFailed) return MISSING
        return data === undefined ? t('searching') : t('resultCount', { count: total })
    }

    const getEmptyDescription = () => {
        if (hasFilter) return t('emptyFiltered')
        return total === 0 ? t('emptyNone') : undefined
    }

    const openSearch = (changes: Partial<ChartSearchParams>) =>
        navigate(getPathname({ href: createChartSearchHref({ ...params, page: FIRST_PAGE, ...changes }, shownColumns), locale }))

    const renderResult = () => {
        if (isFailed) return <RbmsLoadError variant='page' title={t('loadError')} nextFocusRef={contentRef} onRetry={refetch} />
        if (data?.data.length === 0)
            return (
                <EmptyState
                    title={t('emptyTitle')}
                    description={getEmptyDescription()}
                    action={
                        hasFilter ? (
                            <Button variant='outline' size='sm' onClick={() => openSearch({ q: undefined, mode: undefined, level: undefined })}>
                                {t('resetFilters')}
                            </Button>
                        ) : undefined
                    }
                />
            )

        return (
            <DataTable
                label={data ? t('caption') : t('loading')}
                columns={allColumns.filter(({ key }) => !isOptional(key) || shownColumns.some((column) => column === key))}
                rows={data?.data}
                getRowKey={({ sha256 }) => sha256}
            />
        )
    }

    return (
        <PageFrame
            title={tRoute('title')}
            description={tRoute('description')}
            scrollKey={JSON.stringify(params)}
            toolbar={
                <ChartSearchFilter
                    params={params}
                    columns={shownColumns}
                    columnLabels={columnLabels}
                    summary={getSummary()}
                    isPending={isNavigating}
                    onChange={openSearch}
                />
            }
            bottom={
                data ? (
                    <PageNav
                        page={params.page}
                        totalPages={data.pagination.totalPages}
                        getHref={(page) => createChartSearchHref({ ...params, page }, shownColumns)}
                        linkComponent={Link}
                        labels={PAGE_NAV_TEXT[locale]}
                    />
                ) : null
            }>
            <PageContent ref={contentRef}>
                <RefreshRegion isRefreshing={isNavigating} className='flex flex-1 flex-col bg-card'>
                    {renderResult()}
                </RefreshRegion>
            </PageContent>
        </PageFrame>
    )
}
