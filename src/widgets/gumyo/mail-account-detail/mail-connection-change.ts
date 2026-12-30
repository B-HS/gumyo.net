import type { MailboxConnection, MailboxConnectionChanges } from '@entities/mailbox/mailbox-connection.schema'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { MAIL_ACCOUNT_FORM_LABELS } from '@features/gumyo/mail-account/mail-account-form-labels.constant'
import {
    createMailConnectionValuesSchema,
    listMailServerIssues,
    type MailConnectionFormValues,
} from '@features/mail-account-form/mail-connection-form.schema'

/** Connection of an account that signs in with a password, as the hub stores it now. */
export type MailConnectionTarget = Pick<MailboxAccount, 'email'> & { connection: MailboxConnection }

const SERVER_KEYS = [
    { host: 'imapHost', port: 'imapPort', tls: 'imapTls' },
    { host: 'smtpHost', port: 'smtpPort', tls: 'smtpTls' },
] as const

export const PASSWORD_REASON = {
    MISSING: '저장된 비밀번호가 없습니다. 비밀번호를 입력하세요.',
    SERVER: '서버를 바꾸려면 비밀번호를 다시 입력하세요.',
    TLS: 'TLS 를 끄려면 비밀번호를 다시 입력하세요.',
    USERNAME: '사용자 이름을 바꾸려면 비밀번호를 다시 입력하세요.',
} as const

export const toConnectionValues = (
    provider: MailConnectionFormValues['provider'],
    { email, connection }: MailConnectionTarget,
): MailConnectionFormValues => ({
    provider,
    email,
    displayName: '',
    username: connection.username,
    password: '',
    imapHost: connection.imapHost,
    imapPort: String(connection.imapPort),
    imapTls: connection.imapTls,
    smtpHost: connection.smtpHost,
    smtpPort: String(connection.smtpPort),
    smtpTls: connection.smtpTls,
})

const pickChanged = <Value>(value: Value, saved: Value) => (value === saved ? undefined : value)

/**
 * Compares the form with what is stored, by the same rules as the hub.
 * `passwordReason` tells why the hub would refuse the change without the password, and `isMailboxReplaced` that it drops the mail it has stored.
 */
export const describeConnectionChange = (values: MailConnectionFormValues, { email, connection }: MailConnectionTarget) => {
    const username = values.username.trim() || email
    const isUsernameChanged = username !== connection.username
    const [isImapMoved = false, isSmtpMoved = false] = SERVER_KEYS.map(
        ({ host, port }) => values[host].trim().toLowerCase() !== connection[host].toLowerCase() || Number(values[port].trim()) !== connection[port],
    )
    const isTlsDropped = SERVER_KEYS.some(({ tls }) => connection[tls] && !values[tls])

    const getPasswordReason = () => {
        if (!connection.hasPassword) return PASSWORD_REASON.MISSING
        if (isImapMoved || isSmtpMoved) return PASSWORD_REASON.SERVER
        if (isTlsDropped) return PASSWORD_REASON.TLS
        return isUsernameChanged ? PASSWORD_REASON.USERNAME : null
    }

    const newUsername = username === email ? null : username
    const changes: MailboxConnectionChanges = {
        credentials: values.password === '' ? undefined : { password: values.password, username: isUsernameChanged ? newUsername : undefined },
        imapHost: pickChanged(values.imapHost.trim(), connection.imapHost),
        imapPort: pickChanged(Number(values.imapPort.trim()), connection.imapPort),
        imapTls: pickChanged(values.imapTls, connection.imapTls),
        smtpHost: pickChanged(values.smtpHost.trim(), connection.smtpHost),
        smtpPort: pickChanged(Number(values.smtpPort.trim()), connection.smtpPort),
        smtpTls: pickChanged(values.smtpTls, connection.smtpTls),
    }

    return {
        changes,
        hasChanges: isUsernameChanged || Object.values(changes).some((value) => value !== undefined),
        passwordReason: getPasswordReason(),
        isMailboxReplaced: isImapMoved || isUsernameChanged,
    }
}

/** Checks a change of the connection. The password is only required when the hub would refuse the change without it. */
export const createConnectionChangeSchema = (target: MailConnectionTarget) =>
    createMailConnectionValuesSchema(MAIL_ACCOUNT_FORM_LABELS.invalid).superRefine((values, context) => {
        listMailServerIssues(values, MAIL_ACCOUNT_FORM_LABELS.invalid).forEach((issue) => context.addIssue({ code: 'custom', ...issue }))
        if (values.password === '' && describeConnectionChange(values, target).passwordReason !== null)
            context.addIssue({ code: 'custom', path: ['password'], message: MAIL_ACCOUNT_FORM_LABELS.invalid.password })
    })
