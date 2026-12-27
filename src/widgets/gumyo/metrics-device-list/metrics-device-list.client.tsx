'use client'

import { useQuery } from '@tanstack/react-query'
import { Cpu } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { metricsDevicesQueryOptions } from '@entities/gumyo/metrics-token/metrics-token.query'
import type { MetricsDevice } from '@entities/gumyo/metrics-token/metrics-token.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { METRICS_LOG_LIST_PATH } from '@widgets/gumyo/metrics-log-list/metrics-log-list-query'

const PATHNAME = '/admin/metrics/devices'
const TITLE = '수집 기기'
const ADDRESS = { pathname: PATHNAME, query: {} }
const SYSTEM_SEPARATOR = ' · '

const COLUMNS: readonly ResourceTableColumn<MetricsDevice>[] = [
    {
        key: 'device',
        label: '기기',
        isPriority: true,
        render: ({ deviceId, hostname }) => (
            <Link
                href={createListHref(METRICS_LOG_LIST_PATH, {}, { deviceId })}
                prefetch={false}
                title={deviceId}
                className='block max-w-40 truncate leading-normal font-medium hover:underline md:max-w-80'>
                {hostname ?? deviceId}
            </Link>
        ),
    },
    {
        key: 'state',
        label: '상태',
        isPriority: true,
        render: ({ isOnline }) => <StatusBadge tone={isOnline ? 'success' : 'neutral'} label={isOnline ? '켜짐' : '꺼짐'} />,
    },
    { key: 'system', label: '운영체제', render: ({ os, arch }) => [os, arch].filter(Boolean).join(SYSTEM_SEPARATOR) || null },
    { key: 'agentVersion', label: '수집기', className: 'font-mono text-2xs', render: ({ agentVersion }) => agentVersion },
    { key: 'token', label: '토큰', render: ({ tokenAlias }) => tokenAlias },
    { key: 'firstSeenAt', label: '처음 보고', render: ({ firstSeenAt }) => <Timestamp value={firstSeenAt} /> },
    { key: 'lastSeenAt', label: '마지막 보고', render: ({ lastSeenAt }) => <Timestamp value={lastSeenAt} /> },
]

/** Every device that has reported, the latest first. The name leads to its reports. */
export const MetricsDeviceList: FC = () => {
    const { data, isError, refetch } = useQuery(metricsDevicesQueryOptions())

    return (
        <ConsolePage title={TITLE} bottom={<ListFooter {...ADDRESS} pagination={data && { total: data.length }} hasFailed={isError} />}>
            <ResourceTable
                {...ADDRESS}
                label='수집 기기 목록'
                columns={COLUMNS}
                rows={data}
                getRowId={({ deviceId }) => deviceId}
                getRowName={({ deviceId, hostname }) => hostname ?? deviceId}
                empty={{ title: '보고한 기기가 없습니다', icon: <Cpu /> }}
                hasFailed={isError}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
