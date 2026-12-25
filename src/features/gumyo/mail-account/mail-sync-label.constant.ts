import type { MailAccountSyncStatus } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailSyncLogStatus, MailSyncType } from '@entities/gumyo/mail-sync/mail-sync.schema'

export const MAIL_ACCOUNT_SYNC_STATUS_LABEL = {
    pending: '동기화 대기',
    running: '동기화 중',
    success: '동기화 완료',
    error: '동기화 실패',
} as const satisfies Record<MailAccountSyncStatus, string>

export const MAIL_SYNC_LOG_STATUS_LABEL = {
    running: '진행 중',
    success: '성공',
    error: '실패',
} as const satisfies Record<MailSyncLogStatus, string>

export const MAIL_SYNC_TYPE_LABEL = {
    incremental: '새 메일',
    folder: '폴더',
    historical: '지난 메일',
} as const satisfies Record<MailSyncType, string>

/** Stands for the folder of a synchronization that was not about a single one. */
export const ALL_MAIL_FOLDERS_LABEL = '모든 폴더'
