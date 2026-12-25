import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import type { ImportStatus } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { EamusementImportCounts } from '@features/iidx-rank/eamusement-import-counts/eamusement-import-counts'
import { IMPORT_CHANNEL_LABEL_KEYS } from '@features/iidx-rank/eamusement-import-status/import-channel-label-key.constant'
import { Timestamp } from '@shared/ui/timestamp'

export type DashboardImportSummaryProps = {
    status: Pick<ImportStatus, 'importedAt' | 'channel' | 'receivedCount' | 'matchedCount' | 'changedCount'>
}

export const DashboardImportSummary: FC<DashboardImportSummaryProps> = ({ status }) => {
    const titleId = useId()
    const t = useTranslations()

    return (
        <section aria-labelledby={titleId} className='min-w-0 shrink-0 border-t border-border'>
            <div className='flex h-8 min-w-0 items-center gap-2 px-3.5 text-2xs'>
                <Typography asChild variant='micro' className='min-w-0 truncate'>
                    <h3 id={titleId}>{t('settings.eamusementStatusTitle')}</h3>
                </Typography>
                <p className='flex min-w-0 flex-1 items-center justify-between gap-2'>
                    <span className='sr-only'>{t('settings.eamusementChannel')}</span>
                    <span className='shrink-0 text-foreground'>{t(`settings.${IMPORT_CHANNEL_LABEL_KEYS[status.channel]}`)}</span>
                    <span className='sr-only'>{t('home.lastSynced')}</span>
                    <Timestamp value={status.importedAt} titlePrefix={t('home.lastSynced')} />
                </p>
            </div>
            <EamusementImportCounts
                receivedCount={status.receivedCount}
                matchedCount={status.matchedCount}
                changedCount={status.changedCount}
                className='border-t'
            />
        </section>
    )
}
