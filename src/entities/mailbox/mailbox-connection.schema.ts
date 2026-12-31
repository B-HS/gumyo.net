import { z } from 'zod'
import { mailboxAccountSchema, mailboxProviderSchema } from '@entities/mailbox/mailbox.schema'
import { entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** Longest values that the hub accepts. */
export const MAILBOX_ACCOUNT_LIMIT = {
    EMAIL: 255,
    DISPLAY_NAME: 100,
    SIGNATURE: 10_000,
    USERNAME: 255,
    PASSWORD: 256,
    HOST: 255,
    PORT: 65_535,
} as const

const portSchema = z.number().int().positive()

const mailboxConnectionSchema = z.object({
    username: z.string(),
    hasPassword: z.boolean(),
    imapHost: z.string(),
    imapPort: portSchema,
    imapTls: z.boolean(),
    smtpHost: z.string(),
    smtpPort: portSchema,
    smtpTls: z.boolean(),
})

const serverDefaultsSchema = z.object({ host: z.string().nullable(), port: portSchema, tls: z.boolean() })

export const mailboxProviderOptionSchema = z.object({
    id: mailboxProviderSchema,
    method: z.enum(['oauth', 'password']),
    isAvailable: z.boolean(),
    imap: serverDefaultsSchema.nullable(),
    smtp: serverDefaultsSchema.nullable(),
})

const serverTestSchema = z.object({ success: z.boolean(), error: z.string().optional() })

export const mailboxConnectionTestSchema = serverTestSchema.extend({ imap: serverTestSchema, smtp: serverTestSchema })

export const mailboxAccountCreatedSchema = z.object({ id: entityIdSchema })

export const mailboxAccountDetailSchema = mailboxAccountSchema.extend({
    createdAt: isoDateStringSchema,
    connection: mailboxConnectionSchema.nullable(),
})

export type MailboxConnection = z.output<typeof mailboxConnectionSchema>
export type MailboxProviderOption = z.output<typeof mailboxProviderOptionSchema>
export type MailboxConnectionTest = z.output<typeof mailboxConnectionTestSchema>
export type MailboxAccountDetail = z.output<typeof mailboxAccountDetailSchema>

type NewMailboxAccountBase = {
    email: string
    displayName?: string
    signature?: string
    credentials: { username?: string; password: string }
    imapPort?: number
    imapTls?: boolean
    smtpPort?: number
    smtpTls?: boolean
}

/** An account that signs in with a password. Gmail is connected at the hub instead, because it takes no password. */
export type NewMailboxAccount = NewMailboxAccountBase &
    ({ provider: 'naver' | 'daum'; imapHost?: string; smtpHost?: string } | { provider: 'imap'; imapHost: string; smtpHost: string })

/** The Gmail account of a Google account that is already linked to the user. */
export type LinkedGmailAccount = { provider: 'gmail'; email: string; betterAuthAccountId: string }

/** `null` clears the name or the signature. A missing value stays as it is. */
export type MailboxAccountChanges = { displayName?: string | null; signature?: string | null; isActive?: boolean; savesAttachments?: boolean }

/** `null` returns to the server of the provider. The hub wants the password again when it would be sent to another server or without TLS. */
export type MailboxConnectionChanges = {
    credentials?: { username?: string | null; password: string }
    imapHost?: string | null
    imapPort?: number | null
    imapTls?: boolean
    smtpHost?: string | null
    smtpPort?: number | null
    smtpTls?: boolean
}
