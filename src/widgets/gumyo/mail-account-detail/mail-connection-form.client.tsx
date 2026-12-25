'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { type FC, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useUpdateMailConnection } from '@entities/gumyo/mail-account/mail-account.query'
import type { MailConnectionFormValues } from '@features/gumyo/mail-account/mail-connection-form.schema'
import { MailServerFields } from '@features/gumyo/mail-account/mail-server-fields.client'
import { isApiError } from '@shared/api/api-error'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import {
    createConnectionChangeSchema,
    describeConnectionChange,
    type MailConnectionTarget,
    PASSWORD_REASON,
    toConnectionValues,
} from '@widgets/gumyo/mail-account-detail/mail-connection-change'
import { MailConnectField } from '@widgets/gumyo/mail-account-list/mail-connect-field.client'
import { readMailConnectError } from '@widgets/gumyo/mail-account-list/read-mail-connect-error'

export type MailConnectionFormProps = {
    accountId: number
    provider: MailConnectionFormValues['provider']
    target: MailConnectionTarget
    isPending: boolean
    onSubmit: (request: Promise<boolean>) => void
}

const STORED_PASSWORD_HINT = '저장됨. 비밀번호를 바꿀 때만 입력하세요.'

const passwordRefusalSchema = z.object({ fields: z.array(z.object({ path: z.string() })) })

const isPasswordRefused = (error: unknown) => {
    const refusal = passwordRefusalSchema.safeParse(isApiError(error) ? error.details : undefined)
    return refusal.success && refusal.data.fields.some(({ path }) => path === 'credentials')
}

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

        const { issues, message } = readMailConnectError(error, '연결 정보를 바꾸지 못했습니다.')
        setErrorMessage(message)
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
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <MailConnectField control={control} name='username' label='사용자 이름' hint='비우면 이메일을 씁니다.' isLocked={isPending} />
                <MailConnectField
                    control={control}
                    name='password'
                    label='비밀번호'
                    isOptional={passwordReason === null}
                    hint={passwordReason ?? STORED_PASSWORD_HINT}
                    isLocked={isPending}
                />
                <MailServerFields control={control} isLocked={isPending} />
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
            </div>
        </DialogForm>
    )
}
