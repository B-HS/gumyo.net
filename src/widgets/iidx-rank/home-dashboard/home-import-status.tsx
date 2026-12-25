'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { useImportStatus } from '@entities/iidx-rank/eamusement/eamusement.query'
import { DashboardImportSummary } from '@features/iidx-rank/dashboard-profile/dashboard-import-summary'
import { EamusementPlayerInfo } from '@features/iidx-rank/eamusement-player-info/eamusement-player-info'
import { ExtensionStoreLink } from '@features/iidx-rank/extension-store-link/extension-store-link'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'

export const HomeImportStatus: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useImportStatus(true)

    const renderContent = () => {
        if (data?.latest)
            return (
                <div className='shrink-0 border-border @min-[45rem]/dashboard:border-b'>
                    <EamusementPlayerInfo player={data.latest.player} className='grid-cols-2' />
                    <DashboardImportSummary status={data.latest} />
                </div>
            )
        if (data)
            return (
                <EmptyState
                    size='inline'
                    title={t('home.importEmptyTitle')}
                    description={t('home.importEmptyDescription')}
                    action={
                        <Button asChild size='sm'>
                            <ExtensionStoreLink>{t('extension.install')}</ExtensionStoreLink>
                        </Button>
                    }
                />
            )
        if (isError)
            return (
                <LoadError
                    title={t('settings.eamusementStatusLoadError')}
                    description={t('common.retryLater')}
                    retryLabel={t('common.retry')}
                    isRetrying={isFetching}
                    nextFocusRef={contentRef}
                    onRetry={() => refetch()}
                />
            )

        return (
            <LoadingRegion label={t('settings.eamusementStatusLoading')} className='flex min-h-24 flex-1 flex-col p-3.5'>
                <Skeleton className='min-h-0 flex-1' />
            </LoadingRegion>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='flex min-h-0 min-w-0 flex-1 flex-col outline-none'>
            {renderContent()}
        </div>
    )
}
