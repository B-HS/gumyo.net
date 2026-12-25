'use client'

import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import type { FC } from 'react'
import { dashboardQueryOptions } from '@entities/gumyo/dashboard/dashboard.query'
import type { Dashboard } from '@entities/gumyo/dashboard/dashboard.schema'
import { HourlyChart } from '@features/gumyo/hourly-chart/hourly-chart'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { FactTiles } from '@shared/ui/fact-tiles'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { AttentionList } from '@widgets/gumyo/admin-overview/attention-list'
import { createOverviewTiles } from '@widgets/gumyo/admin-overview/overview-tiles'
import { RecentLists, type RecentListsProps } from '@widgets/gumyo/admin-overview/recent-lists.client'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

type AdminOverviewProps = RecentListsProps

const TITLE = '운영 현황'
const SHOWN_KEYS = [
    CONSOLE_QUERY_KEY.DASHBOARD.ALL,
    CONSOLE_QUERY_KEY.REQUEST_LOGS.ALL,
    CONSOLE_QUERY_KEY.USERS.ALL,
    CONSOLE_QUERY_KEY.LOG_EVENTS.ALL,
]

const renderCounts = (dashboard: Dashboard, updatedAt: number) => {
    const { metrics, resources } = createOverviewTiles(dashboard)

    return (
        <>
            <AttentionList todo={dashboard.todo} />
            {metrics.length > 0 ? (
                <FactTiles size='key' items={metrics} className='flex shrink-0 flex-wrap border-b *:min-h-20 *:grow *:basis-[40%] lg:*:basis-0' />
            ) : null}
            {dashboard.requestsByHour ? <HourlyChart rows={dashboard.requestsByHour} now={updatedAt} /> : null}
            {resources.length > 0 ? (
                <Section title='자원' className='shrink-0'>
                    <FactTiles items={resources} className='flex flex-wrap *:grow *:basis-28' />
                </Section>
            ) : null}
        </>
    )
}

export const AdminOverview: FC<AdminOverviewProps> = (access) => {
    const queryClient = useQueryClient()
    const { data, dataUpdatedAt, isError, isFetching, refetch } = useQuery(dashboardQueryOptions())
    const isRefreshing =
        useIsFetching({ predicate: ({ queryKey }) => SHOWN_KEYS.some((key) => key.every((part, index) => part === queryKey[index])) }) > 0

    const handleRefresh = () => {
        SHOWN_KEYS.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }))
    }

    return (
        <ConsolePage
            title={TITLE}
            bottom={
                <BottomBar
                    status={
                        data ? (
                            <span className='flex items-center gap-1.5 text-2xs text-muted-foreground'>
                                집계 <Timestamp value={new Date(dataUpdatedAt).toISOString()} />
                            </span>
                        ) : undefined
                    }
                    actions={<BarButton label='새로고침' icon={<RefreshCw />} isBusy={isRefreshing} onClick={handleRefresh} />}
                />
            }>
            {data ? renderCounts(data, dataUpdatedAt) : null}
            {!data && isError ? (
                <LoadError {...LOAD_ERROR_LABELS} title='현황을 불러오지 못했습니다' isRetrying={isFetching} onRetry={() => void refetch()} />
            ) : null}
            {!data && !isError ? <ListSkeleton label='현황 불러오는 중' hasTrailing /> : null}
            <RecentLists {...access} />
        </ConsolePage>
    )
}
