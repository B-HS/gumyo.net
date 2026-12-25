import { z } from 'zod'
import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'
import type { MailConnectionFormValues } from '@features/gumyo/mail-account/mail-connection-form.schema'
import { isApiError } from '@shared/api/api-error'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'

type FieldIssue = { name: keyof MailConnectionFormValues; message: string }

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string() })) })

const ISSUE_BY_PATH = new Map<string, FieldIssue>([
    ['email', { name: 'email', message: '쓸 수 없는 이메일입니다.' }],
    ['displayName', { name: 'displayName', message: '쓸 수 없는 이름입니다.' }],
    ['credentials.username', { name: 'username', message: '쓸 수 없는 사용자 이름입니다.' }],
    ['credentials.password', { name: 'password', message: '쓸 수 없는 비밀번호입니다.' }],
    ['imapHost', { name: 'imapHost', message: '연결할 수 없는 주소입니다.' }],
    ['imapPort', { name: 'imapPort', message: '쓸 수 없는 포트입니다.' }],
    ['smtpHost', { name: 'smtpHost', message: '연결할 수 없는 주소입니다.' }],
    ['smtpPort', { name: 'smtpPort', message: '쓸 수 없는 포트입니다.' }],
])

/** Splits a refused request into the fields it names and, when it names none, a sentence for the whole form. */
export const readMailConnectError = (error: unknown, fallback: string): { issues: readonly FieldIssue[]; message: string | null } => {
    if (isApiError(error) && error.code === 'MAIL_ACCOUNT_ALREADY_EXISTS')
        return { issues: [{ name: 'email', message: MAIL_ERROR_MESSAGE.MAIL_ACCOUNT_ALREADY_EXISTS }], message: null }

    const refused = refusedFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    const issues = refused.success ? refused.data.fields.flatMap(({ path }) => ISSUE_BY_PATH.get(path) ?? []) : []
    if (issues.length > 0) return { issues, message: null }

    return { issues, message: getConsoleErrorMessage(error, fallback, { ...MAIL_ERROR_MESSAGE, VALIDATION_ERROR: '입력을 확인하세요.' }) }
}
