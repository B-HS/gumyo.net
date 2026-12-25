'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { useImportStatus } from '@entities/iidx-rank/eamusement/eamusement.query'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { NotesRadarChart } from '@features/iidx-rank/notes-radar-chart/notes-radar-chart'
import { NotesRadarList } from '@features/iidx-rank/notes-radar-list/notes-radar-list'
import { DASHBOARD_RADAR_BODY_CLASS_NAME } from '@shared/iidx-rank/constants/dashboard'
import { EmptyState } from '@shared/ui/empty-state'

export const HomeRadarPanel: FC = () => {
    const t = useTranslations('settings')
    const { data, isError, isFetching, refetch } = useImportStatus(true)

    return (
        <DashboardQueryPanel
            title={t('eamusementRadarTitle')}
            data={data && { notesRadar: data.latest?.notesRadar ?? null }}
            isError={isError}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            errorMessage={t('eamusementStatusLoadError')}
            loadingLabel={t('eamusementStatusLoading')}
            empty={data && !data.latest?.notesRadar && <EmptyState size='inline' title={t('eamusementRadarEmpty')} />}>
            {({ notesRadar }) =>
                notesRadar && (
                    <div className={cn('@container-size flex min-w-0 items-center justify-center gap-4', DASHBOARD_RADAR_BODY_CLASS_NAME)}>
                        <NotesRadarChart notesRadar={notesRadar} className='size-[min(100cqh,100cqw-11.5rem)] shrink-0' />
                        <div className='w-42 shrink-0'>
                            <NotesRadarList notesRadar={notesRadar} className='grid-cols-1' />
                        </div>
                    </div>
                )
            }
        </DashboardQueryPanel>
    )
}
