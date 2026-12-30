import { z } from 'zod'
import { MAILBOX_ACCOUNT_LIMIT, type MailboxProviderOption, type NewMailboxAccount } from '@entities/mailbox/mailbox-connection.schema'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'
import { MAIL_PROVIDER_NEEDS } from '@features/mail-account-form/mail-provider-needs.constant'

const { EMAIL, DISPLAY_NAME, USERNAME, PASSWORD, HOST, PORT } = MAILBOX_ACCOUNT_LIMIT
const PORT_PATTERN = /^\d+$/

type InvalidMessages = MailAccountFormLabels['invalid']

/** Creates the schema of the fields without the rules that depend on the provider or on what is already stored. */
export const createMailConnectionValuesSchema = ({ tooLong }: Pick<InvalidMessages, 'tooLong'>) => {
    const limitedText = (max: number) => z.string().trim().max(max, tooLong(max))

    return z.object({
        provider: z.enum(['naver', 'daum', 'imap']),
        email: limitedText(EMAIL),
        displayName: limitedText(DISPLAY_NAME),
        username: limitedText(USERNAME),
        password: z.string().max(PASSWORD, tooLong(PASSWORD)),
        imapHost: limitedText(HOST),
        imapPort: z.string().trim(),
        imapTls: z.boolean(),
        smtpHost: limitedText(HOST),
        smtpPort: z.string().trim(),
        smtpTls: z.boolean(),
    })
}

/** Ports are kept as they were typed. */
export type MailConnectionFormValues = z.infer<ReturnType<typeof createMailConnectionValuesSchema>>
type MailServerValues = Pick<MailConnectionFormValues, 'imapHost' | 'imapPort' | 'imapTls' | 'smtpHost' | 'smtpPort' | 'smtpTls'>

const isPort = (text: string) => PORT_PATTERN.test(text) && Number(text) >= 1 && Number(text) <= PORT

/** Lists the servers that are missing or wrong. */
export const listMailServerIssues = (values: MailServerValues, { host, port }: Pick<InvalidMessages, 'host' | 'port'>) => [
    ...(['imapHost', 'smtpHost'] as const).filter((name) => values[name] === '').map((name) => ({ path: [name], message: host })),
    ...(['imapPort', 'smtpPort'] as const).filter((name) => !isPort(values[name])).map((name) => ({ path: [name], message: port })),
]

/** Creates the check of a new account. Servers are only checked for the provider that shows their fields. */
export const createMailConnectionFormSchema = (messages: InvalidMessages) =>
    createMailConnectionValuesSchema(messages).superRefine((values, context) => {
        if (!z.email().safeParse(values.email).success) context.addIssue({ code: 'custom', path: ['email'], message: messages.email })
        if (values.password === '') context.addIssue({ code: 'custom', path: ['password'], message: messages.password })
        if (!MAIL_PROVIDER_NEEDS[values.provider].servers) return

        listMailServerIssues(values, messages).forEach((issue) => context.addIssue({ code: 'custom', ...issue }))
    })

/** Fills the server fields with the servers that the hub names for a provider. */
export const toMailServerValues = ({ imap, smtp }: Pick<MailboxProviderOption, 'imap' | 'smtp'>): MailServerValues => ({
    imapHost: imap?.host ?? '',
    imapPort: String(imap?.port ?? ''),
    imapTls: imap?.tls ?? true,
    smtpHost: smtp?.host ?? '',
    smtpPort: String(smtp?.port ?? ''),
    smtpTls: smtp?.tls ?? true,
})

/** Turns checked values into the request. Servers are left out for a provider that has its own. */
export const toNewMailAccount = (values: MailConnectionFormValues): NewMailboxAccount => {
    const { provider, email, displayName, username, password, imapHost, imapPort, imapTls, smtpHost, smtpPort, smtpTls } = values
    const account = {
        email,
        displayName: displayName || undefined,
        credentials: { username: username || undefined, password },
    }
    if (provider !== 'imap') return { ...account, provider }

    return { ...account, provider, imapHost, imapPort: Number(imapPort), imapTls, smtpHost, smtpPort: Number(smtpPort), smtpTls }
}
