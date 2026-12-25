'use client'

import { History } from 'lucide-react'
import type { FC } from 'react'
import type { MailSyncSession, MailSyncSessionStatus } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { ResourceTable, type ResourceTableProps } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'
import { CountText } from '@shared/ui/count-text'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { Timestamp } from '@shared/ui/timestamp'
import { createMailAccountColumn, MAIL_FOLDER_COLUMN } from '@widgets/gumyo/mail-sync/mail-sync-columns'
import { ADMIN_MAIL_ACCOUNT_PATH } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { MAIL_SYNC_SESSION_STATUS_LABEL } from '@widgets/gumyo/mail-sync/mail-sync-session-label.constant'

type MailSyncSessionTableProps = Pick<ResourceTableProps<MailSyncSession>, 'pathname' | 'query' | 'rows' | 'hasFailed' | 'isRefreshing' | 'onRetry'>

const TONE_BY_STATUS = {
    running: 'warning',
    paused: 'neutral',
    completed: 'success',
    error: 'danger',
} as const satisfies Record<MailSyncSessionStatus, StatusBadgeProps['tone']>

const COLUMNS: readonly ResourceTableColumn<MailSyncSession>[] = [
    { key: 'started', label: '시작', render: ({ startedAt }) => (startedAt ? <Timestamp value={startedAt} /> : null) },
    createMailAccountColumn(ADMIN_MAIL_ACCOUNT_PATH),
    MAIL_FOLDER_COLUMN,
    {
        key: 'status',
        label: '상태',
        isPriority: true,
        render: ({ status, isStalled }) => (
            <span className='flex items-center gap-2.5 whitespace-nowrap'>
                <StatusBadge tone={TONE_BY_STATUS[status]} label={MAIL_SYNC_SESSION_STATUS_LABEL[status]} />
                {isStalled ? <StatusBadge tone='danger' label='30분 넘게 멈춤' /> : null}
            </span>
        ),
    },
    {
        key: 'progress',
        label: '진행률',
        render: ({ accountEmail, syncedCount, totalEstimate }) => (
            <span className='flex items-center gap-2.5'>
                {totalEstimate ? (
                    <LabeledProgress layout='inline' label={`${accountEmail} 지난 메일 진행률`} value={syncedCount} max={totalEstimate} />
                ) : null}
                <CountText value={syncedCount} unit='통' />
            </span>
        ),
    },
    { key: 'last-batch', label: '마지막으로 받은 때', render: ({ lastBatchAt }) => (lastBatchAt ? <Timestamp value={lastBatchAt} /> : null) },
]

/** Rounds of fetching older mail. */
export const MailSyncSessionTable: FC<MailSyncSessionTableProps> = (table) => (
    <ResourceTable
        {...table}
        label='지난 메일 받기 목록'
        columns={COLUMNS}
        getRowId={({ id }) => id.toString()}
        getRowName={({ accountEmail }) => accountEmail}
        empty={{ title: '지난 메일을 받은 기록이 없습니다', icon: <History /> }}
    />
)
