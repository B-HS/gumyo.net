'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Typography } from '@sharpening/core/components/typography'
import { useImportStatus } from '@entities/iidx-rank/eamusement/eamusement.query'
import { EamusementImportStatus } from '@features/iidx-rank/eamusement-import-status/eamusement-import-status'
import { EamusementPlayerInfo } from '@features/iidx-rank/eamusement-player-info/eamusement-player-info'
import { NotesRadarList } from '@features/iidx-rank/notes-radar-list/notes-radar-list'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'

export const EamusementImportLatest: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const statusQuery = useImportStatus(true)

    const renderContent = () => {
        if (!statusQuery.data && statusQuery.isError)
            return (
                <LoadError
                    title={t('settings.eamusementStatusLoadError')}
                    description={t('common.retryLater')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={statusQuery.isFetching}
                    nextFocusRef={contentRef}
                    onRetry={statusQuery.refetch}
                    className='p-0'
                />
            )

        if (!statusQuery.data)
            return (
                <LoadingRegion label={t('settings.eamusementStatusLoading')} className='grid gap-2'>
                    <Skeleton className='h-4 w-40' />
                    <Skeleton className='h-24 w-full' />
                </LoadingRegion>
            )

        const { latest } = statusQuery.data

        if (!latest) return <Typography variant='muted'>{t('settings.eamusementStatusEmpty')}</Typography>

        return (
            <div className='grid min-w-0 gap-4'>
                <section className='grid min-w-0 gap-2'>
                    <Typography asChild variant='micro'>
                        <h3>{t('settings.eamusementStatusTitle')}</h3>
                    </Typography>
                    <div className='min-w-0 border border-border'>
                        <EamusementImportStatus status={latest} />
                    </div>
                </section>
                <section className='grid min-w-0 gap-2'>
                    <Typography asChild variant='micro'>
                        <h3>{t('settings.eamusementPlayerTitle')}</h3>
                    </Typography>
                    <div className='min-w-0 border border-border'>
                        <EamusementPlayerInfo player={latest.player} />
                    </div>
                </section>
                <section className='grid min-w-0 gap-2'>
                    <Typography asChild variant='micro'>
                        <h3>{t('settings.eamusementRadarTitle')}</h3>
                    </Typography>
                    {latest.notesRadar ? (
                        <div className='min-w-0 border border-border'>
                            <NotesRadarList notesRadar={latest.notesRadar} />
                        </div>
                    ) : (
                        <Typography variant='muted'>{t('settings.eamusementRadarEmpty')}</Typography>
                    )}
                </section>
            </div>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='max-w-xl min-w-0 outline-none'>
            {renderContent()}
        </div>
    )
}
