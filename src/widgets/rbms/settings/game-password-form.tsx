'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import type { NewPasswordInput } from '@entities/rbms/account/account.schema'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'
import { ActionAlert } from '@shared/ui/action-alert'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { PasswordInput } from '@shared/ui/password-input'

type GamePasswordFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    /** Tells password managers whose password it is. */
    loginId: string
    errorMessage: string | null
    isPending: boolean
    onSubmit: (input: NewPasswordInput) => void
}

export const GamePasswordForm: FC<GamePasswordFormProps> = ({ inputRef, loginId, errorMessage, isPending, onSubmit }) => {
    const [password, setPassword] = useState('')
    const [shouldRevokeOthers, setShouldRevokeOthers] = useState(true)
    const [passwordError, setPasswordError] = useState<string>()

    const t = useTranslations('settings.gameAccount')
    const tShared = useTranslations('pages.shared')
    const id = useId()

    const findPasswordError = () => {
        if ([...password].length < PASSWORD_MIN_LENGTH) return t('passwordTooShort', { min: PASSWORD_MIN_LENGTH })
        if (password.length > PASSWORD_MAX_LENGTH) return t('passwordTooLong', { max: PASSWORD_MAX_LENGTH })
        return undefined
    }

    const submit = () => {
        const nextError = findPasswordError()
        setPasswordError(nextError)
        if (nextError === undefined) onSubmit({ password, revoke_others: shouldRevokeOthers })
        else inputRef.current?.focus()
    }

    return (
        <DialogForm
            submitLabel={t('passwordSubmit')}
            cancelLabel={tShared('cancel')}
            busyLabel={t('passwordSaving')}
            canSubmit={password !== ''}
            isPending={isPending}
            onSubmit={submit}>
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <input type='text' name='username' autoComplete='username' value={loginId} readOnly hidden />
                <FormField label={t('newPassword')} htmlFor={id} error={passwordError}>
                    <PasswordInput
                        ref={inputRef}
                        id={id}
                        autoComplete='new-password'
                        value={password}
                        showLabel={t('showPassword')}
                        hideLabel={t('hidePassword')}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={passwordError ? `${id}-error` : undefined}
                        onChange={({ target }) => setPassword(target.value)}
                    />
                </FormField>
                <CheckboxField
                    label={t('revokeOthers')}
                    description={t('revokeOthersDescription')}
                    checked={shouldRevokeOthers}
                    onCheckedChange={setShouldRevokeOthers}
                />
                {errorMessage === null || isPending ? null : (
                    <ActionAlert variant='destructive' icon={<TriangleAlert />} title={t('passwordFailed')} description={errorMessage} />
                )}
            </div>
        </DialogForm>
    )
}
