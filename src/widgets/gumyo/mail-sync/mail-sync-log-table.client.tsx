'use client'

import { Mail } from 'lucide-react'
import { type FC, useState } from 'react'
import type { AdminMailSyncLog, MailSyncLog } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { MAIL_SYNC_TYPE_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { MailSyncLogStatus } from '@features/gumyo/mail-account/mail-sync-log-status'
import { ResourceTable, type ResourceTableProps } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { formatKstDateTime } from '@shared/lib/date'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { createMailAccountColumn, MAIL_FOLDER_COLUMN } from '@widgets/gumyo/mail-sync/mail-sync-columns'
import { MailSyncLogQuickView } from '@widgets/gumyo/mail-sync/mail-sync-log-quick-view.client'

type SyncLog = MailSyncLog | AdminMailSyncLog

type MailSyncLogTableProps = Pick<ResourceTableProps<SyncLog>, 'pathname' | 'query' | 'rows' | 'hasFailed' | 'isRefreshing' | 'onRetry'> & {
    /** Path of the mail accounts, which the email links to. */
    accountPath: string
}

const NUMBER_COLUMN = { align: 'end', className: 'font-mono text-2xs whitespace-nowrap tabular-nums' } as const

const formatOptionalCount = (count: number | null) => (count === null ? null : formatCount(count))

const COLUMNS: readonly ResourceTableColumn<SyncLog>[] = [
    MAIL_FOLDER_COLUMN,
    { key: 'type', label: '종류', className: 'whitespace-nowrap', render: ({ syncType }) => MAIL_SYNC_TYPE_LABEL[syncType] },
    { key: 'status', label: '상태', isPriority: true, className: 'whitespace-nowrap', render: ({ status }) => <MailSyncLogStatus status={status} /> },
    { ...NUMBER_COLUMN, key: 'added', label: '추가', render: ({ messagesAdded }) => formatOptionalCount(messagesAdded) },
    { ...NUMBER_COLUMN, key: 'updated', label: '변경', render: ({ messagesUpdated }) => formatOptionalCount(messagesUpdated) },
    { ...NUMBER_COLUMN, key: 'deleted', label: '삭제', render: ({ messagesDeleted }) => formatOptionalCount(messagesDeleted) },
    {
        ...NUMBER_COLUMN,
        key: 'duration',
        label: '걸린 시간',
        render: ({ durationMs }) => (durationMs === null ? null : `${formatCount(durationMs)}ms`),
    },
]

/** Records of synchronizations. The quick view of a row has the whole reason of a failure. */
export const MailSyncLogTable: FC<MailSyncLogTableProps> = ({ accountPath, ...table }) => {
    const [quickViewLog, setQuickViewLog] = useState<SyncLog | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

    const handleQuickView = (log: SyncLog) => {
        setQuickViewLog(log)
        setIsQuickViewOpen(true)
    }

    return (
        <>
            <ResourceTable
                {...table}
                label='동기화 기록 목록'
                columns={[
                    { key: 'time', label: '시각', render: ({ startedAt, createdAt }) => <Timestamp value={startedAt ?? createdAt} /> },
                    createMailAccountColumn(accountPath),
                    ...COLUMNS,
                ]}
                getRowId={({ id }) => id.toString()}
                getRowName={({ accountEmail, startedAt, createdAt }) => `${accountEmail} ${formatKstDateTime(startedAt ?? createdAt)}`}
                empty={{ title: '동기화한 기록이 없습니다', icon: <Mail /> }}
                onQuickView={handleQuickView}
            />
            {quickViewLog ? <MailSyncLogQuickView log={quickViewLog} isOpen={isQuickViewOpen} onOpenChange={setIsQuickViewOpen} /> : null}
        </>
    )
}
