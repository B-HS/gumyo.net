'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { type FC, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { useUpdateMailConnection } from '@entities/gumyo/mail-account/mail-account.query'
import { getMailConnectErrorMessage } from '@features/gumyo/mail-account/get-mail-connect-error-message'
import { MAIL_ACCOUNT_FORM_LABELS } from '@features/gumyo/mail-account/mail-account-form-labels.constant'
import { listRefusedMailFields } from '@features/mail-account-form/list-refused-mail-fields'
import { MailConnectField } from '@features/mail-account-form/mail-connect-field.client'
import type { MailConnectionFormValues } from '@features/mail-account-form/mail-connection-form.schema'
import { MailServerFields } from '@features/mail-account-form/mail-server-fields.client'
import { readRefusedFields } from '@shared/api/read-refused-fields'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import {
    createConnectionChangeSchema,
    describeConnectionChange,
    type MailConnectionTarget,
    PASSWORD_REASON,
    toConnectionValues,
} from '@widgets/gumyo/mail-account-detail/mail-connection-change'

export type MailConnectionFormProps = {
    accountId: number
    provider: MailConnectionFormValues['provider']
    target: MailConnectionTarget
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}

const STORED_PASSWORD_HINT = '저장됨. 비밀번호를 바꿀 때만 입력하세요.'

const isPasswordRefused = (error: unknown) => readRefusedFields(error).some(({ path }) => path === 'credentials')

export const MailConnectionForm: FC<MailConnectionFormProps> = ({ accountId, provider, target, isPending, onSubmit }) => {
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const savedValues = toConnectionValues(provider, target)
    const { control, handleSubmit, setError } = useForm<MailConnectionFormValues>({
        resolver: zodResolver(createConnectionChangeSchema(target)),
        defaultValues: savedValues,
    })
    const watchedValues = useWatch({ control })
    const { submit: updateConnection } = useUpdateMailConnection()

    const { hasChanges, passwordReason, isMailboxReplaced } = describeConnectionChange({ ...savedValues, ...watchedValues }, target)

    const showError = (error: unknown) => {
        if (isPasswordRefused(error)) {
            setError('password', { message: PASSWORD_REASON.SERVER }, { shouldFocus: true })
            return
        }

        const issues = listRefusedMailFields(error, MAIL_ACCOUNT_FORM_LABELS)
        setErrorMessage(issues.length > 0 ? null : getMailConnectErrorMessage(error, '연결 정보를 바꾸지 못했습니다.'))
        issues.forEach((issue, index) => setError(issue.name, { message: issue.message }, { shouldFocus: index === 0 }))
    }

    const save = async (values: MailConnectionFormValues) => {
        const change = describeConnectionChange(values, target)
        setErrorMessage(null)
        try {
            await updateConnection({ id: accountId, changes: change.changes })
            toast.success(change.isMailboxReplaced ? '연결 정보를 바꿨습니다. 메일을 처음부터 다시 받습니다.' : '연결 정보를 바꿨습니다.')
            return true
        } catch (error) {
            showError(error)
            return false
        }
    }

    return (
        <DialogForm
            submitLabel='저장'
            cancelLabel='취소'
            busyLabel='저장하는 중'
            canSubmit={hasChanges}
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onSubmit(save(values)))()}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <MailConnectField
                    control={control}
                    name='username'
                    labels={MAIL_ACCOUNT_FORM_LABELS}
                    hint={MAIL_ACCOUNT_FORM_LABELS.usernameHint}
                    isLocked={isPending}
                />
                <MailConnectField
                    control={control}
                    name='password'
                    labels={MAIL_ACCOUNT_FORM_LABELS}
                    isOptional={passwordReason === null}
                    hint={passwordReason ?? STORED_PASSWORD_HINT}
                    isLocked={isPending}
                />
                <MailServerFields control={control} labels={MAIL_ACCOUNT_FORM_LABELS} isLocked={isPending} />
                <div role='status' className='empty:hidden'>
                    {isMailboxReplaced ? (
                        <ActionAlert
                            variant='warning'
                            icon={<TriangleAlert />}
                            title='받아 둔 메일이 지워집니다'
                            description='받는 서버나 사용자 이름이 바뀌면 받아 둔 메일을 지우고 처음부터 다시 받습니다. 메일 서버의 원본은 남습니다.'
                        />
                    ) : null}
                </div>
                <div role='alert' className='empty:hidden'>
                    {errorMessage ? <ActionAlert variant='destructive' description={errorMessage} /> : null}
                </div>
            </ScrollFrame>
        </DialogForm>
    )
}
