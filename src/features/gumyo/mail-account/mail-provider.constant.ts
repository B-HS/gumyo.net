import type { MailboxProvider } from '@entities/mailbox/mailbox.schema'

export const MAIL_PROVIDER_LABEL = {
    gmail: 'Gmail',
    naver: '네이버 메일',
    daum: '다음 메일',
    imap: '직접 입력(IMAP)',
} as const satisfies Record<MailboxProvider, string>
