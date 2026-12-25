import type { MailProvider } from '@entities/gumyo/mail-account/mail-account.schema'

export const MAIL_PROVIDER_LABEL = {
    gmail: 'Gmail',
    naver: '네이버 메일',
    daum: '다음 메일',
    imap: '직접 입력(IMAP)',
} as const satisfies Record<MailProvider, string>

/** What the user types to connect an account. Gmail asks for nothing, because it is connected at Google. */
export const MAIL_PROVIDER_NEEDS = {
    gmail: { password: false, servers: false },
    naver: { password: true, servers: false },
    daum: { password: true, servers: false },
    imap: { password: true, servers: true },
} as const satisfies Record<MailProvider, { password: boolean; servers: boolean }>
