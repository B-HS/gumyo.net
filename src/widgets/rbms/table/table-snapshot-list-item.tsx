'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TableSnapshotSummary } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { TableSnapshotCard } from '@features/rbms/table/table-snapshot-card'
import { CopyButton } from '@shared/ui/copy-button'
import { summarizeTableRecords } from '@widgets/rbms/table/table-snapshot-filter'
import { useTableRecords } from '@widgets/rbms/table/use-table-records'

type TableSnapshotListItemProps = { table: TableSnapshotSummary; tableUrl: string }

const PROGRESS_NOTE_KEY = {
    pending: 'signInPrompt',
    guest: 'signInPrompt',
    unlinked: 'connectPrompt',
    unknown: 'recordsFailed',
    player: 'recordsFailed',
} as const

export const TableSnapshotListItem: FC<TableSnapshotListItemProps> = ({ table, tableUrl }) => {
    const t = useTranslations()
    const { viewer, records, isRecordPending } = useTableRecords(table.id)

    return (
        <TableSnapshotCard
            table={table}
            progress={records && summarizeTableRecords(records, table.entry_count)}
            isProgressPending={isRecordPending}
            progressNote={t(`pages.table.snapshotCard.${PROGRESS_NOTE_KEY[viewer.status]}`)}
            note={table.source ? t('browse.table.source', { name: table.source.name, maker: table.source.maker }) : undefined}
            action={
                <CopyButton
                    text={tableUrl}
                    label={t('browse.table.copyTableUrl')}
                    aria-label={`${t('browse.table.copyTableUrl')} · ${table.name}`}
                    messages={{ success: t('browse.table.copiedTableUrl'), error: t('pages.copyButton.failed') }}
                />
            }
        />
    )
}
