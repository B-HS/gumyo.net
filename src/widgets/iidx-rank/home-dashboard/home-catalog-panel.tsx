'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import type { Catalog } from '@entities/iidx-rank/catalog/catalog.dto'
import { useDashboardCatalog } from '@entities/iidx-rank/dashboard/dashboard.query'
import type { DashboardPanelProps } from '@features/iidx-rank/dashboard-panel/dashboard-panel'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { EmptyState } from '@shared/ui/empty-state'

type HomeCatalogPanelProps = Omit<DashboardPanelProps, 'children'> & {
    children: (catalog: Catalog) => ReactNode
}

export const HomeCatalogPanel: FC<HomeCatalogPanelProps> = ({ children, ...panelProps }) => {
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useDashboardCatalog()

    return (
        <DashboardQueryPanel
            {...panelProps}
            data={data}
            isError={isError}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            errorMessage={t('home.catalogLoadError')}
            loadingLabel={t('home.catalogLoading')}
            empty={data?.charts.length === 0 && <EmptyState size='inline' title={t('checker.emptyCatalogTitle')} />}>
            {children}
        </DashboardQueryPanel>
    )
}
