import { z } from 'zod'
import { MAIL_ACCOUNT_LIMIT, type MailProviderOption, type NewMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { MAIL_PROVIDER_NEEDS } from '@features/gumyo/mail-account/mail-provider.constant'

const { EMAIL, DISPLAY_NAME, USERNAME, PASSWORD, HOST, PORT } = MAIL_ACCOUNT_LIMIT
const PORT_PATTERN = /^\d+$/

const limitedText = (label: string, max: number) => z.string().trim().max(max, `${label} ${max}자까지 쓸 수 있습니다.`)

/** The fields of the form without the rules that depend on the provider or on what is already stored. */
export const mailConnectionValuesSchema = z.object({
    provider: z.enum(['naver', 'daum', 'imap']),
    email: limitedText('이메일은', EMAIL),
    displayName: limitedText('이름은', DISPLAY_NAME),
    username: limitedText('사용자 이름은', USERNAME),
    password: z.string().max(PASSWORD, `비밀번호는 ${PASSWORD}자까지 쓸 수 있습니다.`),
    imapHost: limitedText('서버 주소는', HOST),
    imapPort: z.string().trim(),
    imapTls: z.boolean(),
    smtpHost: limitedText('서버 주소는', HOST),
    smtpPort: z.string().trim(),
    smtpTls: z.boolean(),
})

/** Ports are kept as they were typed. */
export type MailConnectionFormValues = z.infer<typeof mailConnectionValuesSchema>
export type MailServerValues = Pick<MailConnectionFormValues, 'imapHost' | 'imapPort' | 'imapTls' | 'smtpHost' | 'smtpPort' | 'smtpTls'>

const isPort = (text: string) => PORT_PATTERN.test(text) && Number(text) >= 1 && Number(text) <= PORT

/** Lists what is wrong with the servers. A host may stay empty when the provider has its own. */
export const listMailServerIssues = (values: MailServerValues, isHostRequired: boolean) => [
    ...(['imapHost', 'smtpHost'] as const)
        .filter((name) => isHostRequired && values[name] === '')
        .map((name) => ({ path: [name], message: '서버 주소를 입력하세요.' })),
    ...(['imapPort', 'smtpPort'] as const)
        .filter((name) => !isPort(values[name]))
        .map((name) => ({ path: [name], message: `포트는 1부터 ${PORT}까지의 숫자입니다.` })),
]

/** Checks a new account. Servers are only checked for the provider that shows their fields. */
export const mailConnectionFormSchema = mailConnectionValuesSchema.superRefine((values, context) => {
    if (!z.email().safeParse(values.email).success) context.addIssue({ code: 'custom', path: ['email'], message: '이메일 주소를 입력하세요.' })
    if (values.password === '') context.addIssue({ code: 'custom', path: ['password'], message: '비밀번호를 입력하세요.' })
    if (!MAIL_PROVIDER_NEEDS[values.provider].servers) return

    listMailServerIssues(values, true).forEach((issue) => context.addIssue({ code: 'custom', ...issue }))
})

/** Fills the server fields with the servers that the hub names for a provider. */
export const toMailServerValues = ({ imap, smtp }: Pick<MailProviderOption, 'imap' | 'smtp'>): MailServerValues => ({
    imapHost: imap?.host ?? '',
    imapPort: String(imap?.port ?? ''),
    imapTls: imap?.tls ?? true,
    smtpHost: smtp?.host ?? '',
    smtpPort: String(smtp?.port ?? ''),
    smtpTls: smtp?.tls ?? true,
})

/** Turns checked values into the request. Servers are left out for a provider that has its own. */
export const toNewMailAccount = (values: MailConnectionFormValues): NewMailAccount => {
    const { provider, email, displayName, username, password, imapHost, imapPort, imapTls, smtpHost, smtpPort, smtpTls } = values
    const account = {
        email,
        displayName: displayName || undefined,
        credentials: { username: username || undefined, password },
    }
    if (provider !== 'imap') return { ...account, provider }

    return { ...account, provider, imapHost, imapPort: Number(imapPort), imapTls, smtpHost, smtpPort: Number(smtpPort), smtpTls }
}
