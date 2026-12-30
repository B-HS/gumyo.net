import type { FC } from 'react'
import type { AdminMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailboxAccountSyncStatus } from '@entities/mailbox/mailbox.schema'
import { MAIL_ACCOUNT_SYNC_STATUS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

export type MailAccountStatusProps = Pick<AdminMailAccount, 'isActive' | 'lastSyncStatus'>

const TONE_BY_STATUS = {
    pending: 'neutral',
    running: 'warning',
    success: 'success',
    error: 'danger',
} as const satisfies Record<MailboxAccountSyncStatus, StatusBadgeProps['tone']>

/** State of a mail account in one badge. An account that is turned off says so even when its last synchronization failed. */
export const MailAccountStatus: FC<MailAccountStatusProps> = ({ isActive, lastSyncStatus }) => {
    if (!isActive) return <StatusBadge tone='neutral' label='사용 중지' className='whitespace-nowrap' />

    const status = lastSyncStatus ?? 'pending'
    return <StatusBadge tone={TONE_BY_STATUS[status]} label={MAIL_ACCOUNT_SYNC_STATUS_LABEL[status]} className='whitespace-nowrap' />
}
