import type { FC } from 'react'
import type { MailSyncLogStatus as LogStatus } from '@entities/gumyo/mail-sync/mail-sync.schema'
import { MAIL_SYNC_LOG_STATUS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

export type MailSyncLogStatusProps = { status: LogStatus }

const TONE_BY_STATUS = {
    running: 'warning',
    success: 'success',
    error: 'danger',
} as const satisfies Record<LogStatus, StatusBadgeProps['tone']>

export const MailSyncLogStatus: FC<MailSyncLogStatusProps> = ({ status }) => (
    <StatusBadge tone={TONE_BY_STATUS[status]} label={MAIL_SYNC_LOG_STATUS_LABEL[status]} />
)
