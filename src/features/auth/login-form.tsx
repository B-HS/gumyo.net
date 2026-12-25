'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useId, type FC, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { PasswordInput } from '@shared/ui/password-input'

export type LoginValues = { identifier: string; password: string }
export type LoginFormLabels = {
    identifier: string
    identifierPlaceholder?: string
    password: string
    showPassword: string
    hidePassword: string
    submit: string
    submitting: string
    signInFailed: string
}
export type LoginFormProps = {
    schema: z.ZodType<LoginValues, LoginValues>
    identifierType: 'email' | 'text'
    labels: LoginFormLabels
    errorMessage: string | null
    isPending: boolean
    isLocked?: boolean
    secondaryAction?: ReactNode
    onSubmit: (values: LoginValues) => void
}

const IDENTIFIER_AUTO_COMPLETE = { email: 'email', text: 'username' } as const
const EMPTY_VALUES: LoginValues = { identifier: '', password: '' }

/**
 * Identifier and password form. `errorMessage` is the server error, shown under `labels.signInFailed`. It is hidden while `isPending`, so the same message is announced again when it returns.
 * Pass `isLocked` while another way to sign in is in progress. It blocks the submit button and the Enter key.
 */
export const LoginForm: FC<LoginFormProps> = ({
    schema,
    identifierType,
    labels,
    errorMessage,
    isPending,
    isLocked = false,
    secondaryAction,
    onSubmit,
}) => {
    const formId = useId()
    const { register, handleSubmit, formState } = useForm<LoginValues>({ resolver: zodResolver(schema), defaultValues: EMPTY_VALUES })

    const { errors } = formState
    const identifierId = `${formId}-identifier`
    const passwordId = `${formId}-password`
    const serverErrorId = `${formId}-server-error`
    const serverError = isPending ? null : errorMessage

    const submitValues = (values: LoginValues) => {
        if (!isPending && !isLocked) onSubmit(values)
    }

    return (
        <form data-slot='login-form' method='post' noValidate className='flex flex-col gap-4' onSubmit={handleSubmit(submitValues)}>
            <FieldGroup>
                <FormField label={labels.identifier} htmlFor={identifierId} error={errors.identifier?.message}>
                    <Input
                        id={identifierId}
                        type={identifierType}
                        autoComplete={IDENTIFIER_AUTO_COMPLETE[identifierType]}
                        autoCapitalize='none'
                        spellCheck={false}
                        placeholder={labels.identifierPlaceholder}
                        aria-invalid={Boolean(errors.identifier)}
                        aria-describedby={joinIds(Boolean(errors.identifier) && `${identifierId}-error`, serverError !== null && serverErrorId)}
                        {...register('identifier')}
                    />
                </FormField>
                <FormField label={labels.password} htmlFor={passwordId} error={errors.password?.message}>
                    <PasswordInput
                        id={passwordId}
                        autoComplete='current-password'
                        showLabel={labels.showPassword}
                        hideLabel={labels.hidePassword}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={joinIds(Boolean(errors.password) && `${passwordId}-error`, serverError !== null && serverErrorId)}
                        {...register('password')}
                    />
                </FormField>
            </FieldGroup>
            {serverError === null ? null : (
                <ActionAlert
                    id={serverErrorId}
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={labels.signInFailed}
                    description={serverError}
                    className='px-4 py-3.5'
                />
            )}
            <div className='flex flex-col gap-2 sm:flex-row'>
                <BusyButton
                    type='submit'
                    size='lg'
                    isBusy={isPending}
                    busyLabel={labels.submitting}
                    disabled={isLocked && !isPending}
                    className='sm:flex-1'>
                    {labels.submit}
                </BusyButton>
                {secondaryAction}
            </div>
        </form>
    )
}
