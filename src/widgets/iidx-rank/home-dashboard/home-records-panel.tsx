'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { useDashboardRecords } from '@entities/iidx-rank/dashboard/dashboard.query'
import type { DashboardPanelProps } from '@features/iidx-rank/dashboard-panel/dashboard-panel'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { EmptyState } from '@shared/ui/empty-state'

type DashboardRecords = NonNullable<ReturnType<typeof useDashboardRecords>['data']>

type HomeRecordsPanelProps = Omit<DashboardPanelProps, 'children'> & {
    userId: string
    children: (records: DashboardRecords) => ReactNode
}

export const HomeRecordsPanel: FC<HomeRecordsPanelProps> = ({ userId, children, ...panelProps }) => {
    const t = useTranslations('checker')
    const { data, isError, isRetrying, retry } = useDashboardRecords(userId)

    return (
        <DashboardQueryPanel
            {...panelProps}
            data={data}
            isError={isError}
            isRetrying={isRetrying}
            onRetry={retry}
            errorMessage={t('recordLoadErrorTitle')}
            loadingLabel={t('loadingRecords')}
            empty={data?.charts.length === 0 && <EmptyState size='inline' title={t('emptyCatalogTitle')} />}>
            {children}
        </DashboardQueryPanel>
    )
}
