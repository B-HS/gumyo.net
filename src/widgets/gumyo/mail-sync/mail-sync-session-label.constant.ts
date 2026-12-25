import type { MailSyncSessionStatus } from '@entities/gumyo/mail-sync/mail-sync.schema'

export const MAIL_SYNC_SESSION_STATUS_LABEL = {
    running: '받는 중',
    paused: '잠시 멈춤',
    completed: '완료',
    error: '실패',
} as const satisfies Record<MailSyncSessionStatus, string>
