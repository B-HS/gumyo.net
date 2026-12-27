'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Activity } from 'lucide-react'
import { type FC, useState } from 'react'
import { listMetricsFields } from '@entities/gumyo/metrics-log/metrics-field'
import { metricsLogListQueryOptions } from '@entities/gumyo/metrics-log/metrics-log.query'
import type { MetricsLog } from '@entities/gumyo/metrics-log/metrics-log.schema'
import { metricsDevicesQueryOptions } from '@entities/gumyo/metrics-token/metrics-token.query'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { METRICS_LOG_LIST_PATH, type MetricsLogListAddress } from '@widgets/gumyo/metrics-log-list/metrics-log-list-query'
import { MetricsLogQuickView } from '@widgets/gumyo/metrics-log-list/metrics-log-quick-view.client'
import { MetricsTrend } from '@widgets/gumyo/metrics-log-list/metrics-trend.client'

type MetricsLogListProps = { query: MetricsLogListAddress }

const TITLE = '수집 기록'

const COLUMNS: readonly ResourceTableColumn<MetricsLog>[] = [
    { key: 'receivedAt', label: '받은 시각', isPriority: true, render: ({ receivedAt }) => <Timestamp value={receivedAt} /> },
    {
        key: 'device',
        label: '기기',
        isPriority: true,
        render: ({ deviceId, hostname }) => (
            <span title={deviceId} className='block max-w-40 truncate leading-normal font-medium md:max-w-80'>
                {hostname ?? deviceId}
            </span>
        ),
    },
    { key: 'agentVersion', label: '수집기', className: 'font-mono text-2xs', render: ({ agentVersion }) => agentVersion },
    { key: 'token', label: '토큰', render: ({ tokenAlias }) => tokenAlias },
]

/** Reports of the devices. With a device chosen, the trend of one of its numbers is above them. */
export const MetricsLogList: FC<MetricsLogListProps> = ({ query }) => {
    const [quickViewLog, setQuickViewLog] = useState<MetricsLog | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

    const { data: devices = [] } = useQuery(metricsDevicesQueryOptions())
    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...metricsLogListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(METRICS_LOG_LIST_PATH, query, { page }),
    })

    const { deviceId, from, to } = query
    const address = { pathname: METRICS_LOG_LIST_PATH, query }
    const device = devices.find((item) => item.deviceId === deviceId)
    const latest = data?.data.find((log) => log.deviceId === deviceId)
    const fields = latest === undefined ? [] : listMetricsFields(latest.payload)
    const field = query.field ?? fields[0]
    const deviceOptions = devices.map((item) => ({ value: item.deviceId, label: item.hostname ?? item.deviceId }))
    const conditions: readonly ListCondition[] = [
        ...(deviceId ? [{ name: '기기', value: device?.hostname ?? deviceId, params: ['deviceId', 'field'] }] : []),
        ...createPeriodConditions({ from, to }),
    ]

    const handleQuickView = (log: MetricsLog) => {
        setQuickViewLog(log)
        setIsQuickViewOpen(true)
    }

    return (
        <>
            <ConsolePage
                title={TITLE}
                scrollKey={createListSearch(query)}
                toolbar={
                    <ListToolbar {...address} label={TITLE} conditions={conditions}>
                        <ListSelect {...address} label='기기' param='deviceId' allLabel='모든 기기' options={deviceOptions} />
                        {fields.length > 0 && field ? (
                            <ListSelect
                                {...address}
                                query={{ ...query, field }}
                                label='추이로 볼 값'
                                param='field'
                                options={fields.map((path) => ({ value: path, label: path }))}
                            />
                        ) : null}
                        <ListDateRange {...address} label='기간' />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} note='7일이 지나면 저장소로 옮김' />}>
                {deviceId && field ? <MetricsTrend deviceId={deviceId} field={field} from={from} to={to} /> : null}
                <ResourceTable
                    {...address}
                    label='수집 기록 목록'
                    columns={COLUMNS}
                    rows={isPastEnd ? undefined : data?.data}
                    getRowId={({ position }) => position.toString()}
                    getRowName={({ deviceId: id, hostname }) => hostname ?? id}
                    empty={{ title: '받은 기록이 없습니다', icon: <Activity /> }}
                    hasFailed={isError}
                    isRefreshing={isPlaceholderData}
                    onRetry={() => refetch()}
                    onQuickView={handleQuickView}
                />
            </ConsolePage>
            {quickViewLog ? <MetricsLogQuickView log={quickViewLog} isOpen={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} /> : null}
        </>
    )
}
