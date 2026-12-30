'use client'

import { TriangleAlert } from 'lucide-react'
import { type FC, type RefObject, useId, useState } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { PasswordInput } from '@shared/ui/password-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type NewPasswordValues = { password: string; shouldRevokeOthers: boolean }

type NewPasswordFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    /** Tells password managers whose password it is. */
    username?: string
    labels: {
        password: string
        showPassword: string
        hidePassword: string
        revokeOthers: string
        revokeOthersDescription: string
        submit: string
        submitting: string
        cancel: string
        failed: string
    }
    errorMessage: string | null
    isPending: boolean
    /** Returns what is wrong with the password, or `undefined` when it can be sent. */
    findPasswordError: (password: string) => string | undefined
    onSubmit: (values: NewPasswordValues) => void
}

/** Asks for a new password and whether to end the other sessions. It belongs inside a `SubmitDialog`. */
export const NewPasswordForm: FC<NewPasswordFormProps> = ({ inputRef, username, labels, errorMessage, isPending, findPasswordError, onSubmit }) => {
    const [password, setPassword] = useState('')
    const [shouldRevokeOthers, setShouldRevokeOthers] = useState(true)
    const [passwordError, setPasswordError] = useState<string>()

    const id = useId()

    const submit = () => {
        const nextError = findPasswordError(password)
        setPasswordError(nextError)
        if (nextError === undefined) onSubmit({ password, shouldRevokeOthers })
        else inputRef.current?.focus()
    }

    return (
        <DialogForm
            submitLabel={labels.submit}
            cancelLabel={labels.cancel}
            busyLabel={labels.submitting}
            canSubmit={password !== ''}
            isPending={isPending}
            onSubmit={submit}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                {username === undefined ? null : <input type='text' name='username' autoComplete='username' value={username} readOnly hidden />}
                <FormField label={labels.password} htmlFor={id} error={passwordError}>
                    <PasswordInput
                        ref={inputRef}
                        id={id}
                        autoComplete='new-password'
                        value={password}
                        showLabel={labels.showPassword}
                        hideLabel={labels.hidePassword}
                        aria-invalid={Boolean(passwordError)}
                        aria-describedby={passwordError ? `${id}-error` : undefined}
                        onChange={({ target }) => setPassword(target.value)}
                    />
                </FormField>
                <CheckboxField
                    label={labels.revokeOthers}
                    description={labels.revokeOthersDescription}
                    checked={shouldRevokeOthers}
                    onCheckedChange={setShouldRevokeOthers}
                />
                {errorMessage === null || isPending ? null : (
                    <ActionAlert variant='destructive' icon={<TriangleAlert />} title={labels.failed} description={errorMessage} />
                )}
            </ScrollFrame>
        </DialogForm>
    )
}
