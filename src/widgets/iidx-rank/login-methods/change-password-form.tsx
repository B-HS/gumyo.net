'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import type { NewPassword } from '@entities/iidx-rank/account/account.dto'
import { createPasswordSchema } from '@features/iidx-rank/auth/create-password-schema'
import { ActionAlert } from '@shared/ui/action-alert'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { PasswordInput } from '@shared/ui/password-input'

type ChangePasswordFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    errorMessage: string | null
    isPending: boolean
    onSubmit: (input: NewPassword) => void
}

export const ChangePasswordForm: FC<ChangePasswordFormProps> = ({ inputRef, errorMessage, isPending, onSubmit }) => {
    const [password, setPassword] = useState('')
    const [revokeOthers, setRevokeOthers] = useState(true)
    const [passwordError, setPasswordError] = useState<string>()

    const t = useTranslations()
    const id = useId()

    const submit = () => {
        const result = createPasswordSchema({ tooShort: t('auth.passwordTooShort'), tooLong: t('auth.passwordTooLong') }).safeParse(password)
        setPasswordError(result.error?.issues[0]?.message)
        if (result.success) onSubmit({ password, revokeOthers })
        else inputRef.current?.focus()
    }

    return (
        <DialogForm
            submitLabel={t('account.passwordSubmit')}
            cancelLabel={t('ui.cancel')}
            busyLabel={t('common.saving')}
            canSubmit={password !== ''}
            isPending={isPending}
            onSubmit={submit}>
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <FormField label={t('account.newPasswordLabel')} htmlFor={id} error={passwordError}>
                    <PasswordInput
                        ref={inputRef}
                        id={id}
                        autoComplete='new-password'
                        value={password}
                        showLabel={t('auth.showPassword')}
                        hideLabel={t('auth.hidePassword')}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={passwordError ? `${id}-error` : undefined}
                        onChange={({ target }) => setPassword(target.value)}
                    />
                </FormField>
                <CheckboxField
                    label={t('account.revokeOthersLabel')}
                    description={t('account.revokeOthersDescription')}
                    checked={revokeOthers}
                    onCheckedChange={setRevokeOthers}
                />
                {errorMessage === null || isPending ? null : (
                    <ActionAlert variant='destructive' icon={<TriangleAlert />} title={t('account.passwordFailed')} description={errorMessage} />
                )}
            </div>
        </DialogForm>
    )
}
