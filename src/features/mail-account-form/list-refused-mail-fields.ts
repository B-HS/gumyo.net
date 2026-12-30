import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'
import type { MailConnectionFormValues } from '@features/mail-account-form/mail-connection-form.schema'
import { isApiError } from '@shared/api/api-error'
import { readRefusedFields } from '@shared/api/read-refused-fields'

type FieldName = keyof MailConnectionFormValues
type FieldIssue = { name: FieldName; message: string }

const REFUSED_FIELDS = new Map<string, { name: FieldName; reason: keyof MailAccountFormLabels['refused'] }>([
    ['email', { name: 'email', reason: 'email' }],
    ['displayName', { name: 'displayName', reason: 'displayName' }],
    ['credentials.username', { name: 'username', reason: 'username' }],
    ['credentials.password', { name: 'password', reason: 'password' }],
    ['imapHost', { name: 'imapHost', reason: 'host' }],
    ['imapPort', { name: 'imapPort', reason: 'port' }],
    ['smtpHost', { name: 'smtpHost', reason: 'host' }],
    ['smtpPort', { name: 'smtpPort', reason: 'port' }],
])

/** Lists the fields that a refused request names. It is empty when the sentence is for the whole form. */
export const listRefusedMailFields = (
    error: unknown,
    { refused, alreadyConnected }: Pick<MailAccountFormLabels, 'refused' | 'alreadyConnected'>,
): readonly FieldIssue[] => {
    if (isApiError(error) && error.code === 'MAIL_ACCOUNT_ALREADY_EXISTS') return [{ name: 'email', message: alreadyConnected }]

    return readRefusedFields(error).flatMap(({ path }) => {
        const field = REFUSED_FIELDS.get(path)
        return field === undefined ? [] : [{ name: field.name, message: refused[field.reason] }]
    })
}
