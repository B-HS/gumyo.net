import type { MailboxProvider } from '@entities/mailbox/mailbox.schema'

type ServerFieldName = 'host' | 'port'
type AccountFieldName = 'email' | 'displayName' | 'username' | 'password'

/** Every text of the forms that connect a mail account, in the language of the site. */
export type MailAccountFormLabels = {
    service: string
    provider: Record<MailboxProvider, string>
    /** The line below the services for those that the hub is not set up for. */
    unavailable: (names: string) => string
    field: Record<AccountFieldName | ServerFieldName | 'tls', string>
    server: Record<'imap' | 'smtp', string>
    optional: string
    usernameHint: string
    passwordHint: string
    tlsOffHint: string
    showPassword: string
    hidePassword: string
    test: string
    testing: string
    testHint: string
    result: Record<'title' | 'imap' | 'smtp' | 'success' | 'failure', string>
    submit: string
    submitting: string
    cancel: string
    /** What is missing or wrong in a field before anything is sent. */
    invalid: Record<Exclude<AccountFieldName, 'displayName' | 'username'> | ServerFieldName, string> & { tooLong: (max: number) => string }
    /** What the hub refused in a field. */
    refused: Record<AccountFieldName | ServerFieldName, string>
    alreadyConnected: string
    testFailed: string
    saveFailed: string
}
