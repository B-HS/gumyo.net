import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import type { ImportStatus } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { EamusementImportCounts } from '@features/iidx-rank/eamusement-import-counts/eamusement-import-counts'
import { IMPORT_CHANNEL_LABEL_KEYS } from '@features/iidx-rank/eamusement-import-status/import-channel-label-key.constant'
import { FactList } from '@shared/ui/fact-list'
import { Timestamp } from '@shared/ui/timestamp'

type EamusementImportStatusProps = {
    status: Pick<ImportStatus, 'importedAt' | 'channel' | 'receivedCount' | 'matchedCount' | 'changedCount'>
}

export const EamusementImportStatus: FC<EamusementImportStatusProps> = ({ status }) => {
    const t = useTranslations('settings')
    const items = [
        { id: 'importedAt', label: t('eamusementImportedAt'), value: <Timestamp value={status.importedAt} /> },
        { id: 'channel', label: t('eamusementChannel'), value: t(IMPORT_CHANNEL_LABEL_KEYS[status.channel]) },
    ]

    return (
        <div className='min-w-0'>
            <FactList items={items} className='sm:grid-cols-2' />
            <EamusementImportCounts
                receivedCount={status.receivedCount}
                matchedCount={status.matchedCount}
                changedCount={status.changedCount}
                className='border-t'
            />
        </div>
    )
}
