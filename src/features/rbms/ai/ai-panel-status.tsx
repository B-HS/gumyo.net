'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { LoadingRegion } from '@shared/ui/loading-region'

export type AiPanelStatusProps = {
    /** The result of `useQuery`. Nothing is drawn once it has data. */
    query: { isPending: boolean; isLoadingError: boolean; refetch: () => Promise<unknown> }
    loadingLabel: string
    errorTitle: string
}

/** First load of a panel and its failure. */
export const AiPanelStatus: FC<AiPanelStatusProps> = ({ query: { isPending, isLoadingError, refetch }, loadingLabel, errorTitle }) => {
    const t = useTranslations('pages.state')

    if (isPending)
        return (
            <LoadingRegion label={loadingLabel}>
                <Skeleton className='h-24' />
            </LoadingRegion>
        )

    return isLoadingError ? <RbmsLoadError title={errorTitle} description={t('requestFailed')} onRetry={() => refetch()} className='p-0' /> : null
}
