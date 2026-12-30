import type { MailboxProvider } from '@entities/mailbox/mailbox.schema'

/** What the user types to connect an account. Gmail asks for nothing, because it is connected at Google. */
export const MAIL_PROVIDER_NEEDS = {
    gmail: { password: false, servers: false },
    naver: { password: true, servers: false },
    daum: { password: true, servers: false },
    imap: { password: true, servers: true },
} as const satisfies Record<MailboxProvider, { password: boolean; servers: boolean }>
