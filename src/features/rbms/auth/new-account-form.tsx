'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { DISPLAY_NAME_MAX_LENGTH, LOGIN_ID_MAX_LENGTH, LOGIN_ID_MIN_LENGTH, RESERVED_LOGIN_ID } from '@features/rbms/auth/account-limit.constant'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { PasswordInput } from '@shared/ui/password-input'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type NewAccountValues = { id: string; email: string; name: string; password: string; passwordConfirm: string }

type NewAccountFormProps = {
    /** Whether to ask for an email address. A user of the hub already has one there. */
    hasEmail: boolean
    defaultName?: string
    submitLabel: string
    errorMessage: string | null
    isPending: boolean
    isLocked?: boolean
    onSubmit: (values: NewAccountValues) => void
}

const LOGIN_ID_PATTERN = /^[a-zA-Z0-9_-]+$/

/** Asks for everything that a new game account needs. `errorMessage` is the refusal of the server. */
export const NewAccountForm: FC<NewAccountFormProps> = ({
    hasEmail,
    defaultName = '',
    submitLabel,
    errorMessage,
    isPending,
    isLocked = false,
    onSubmit,
}) => {
    const formId = useId()
    const t = useTranslations('browse.auth')
    const schema = z
        .object({
            id: z
                .string()
                .min(LOGIN_ID_MIN_LENGTH, t('errors.idMin', { min: LOGIN_ID_MIN_LENGTH }))
                .max(LOGIN_ID_MAX_LENGTH, t('errors.idMax', { max: LOGIN_ID_MAX_LENGTH }))
                .regex(LOGIN_ID_PATTERN, t('errors.idPattern'))
                .refine((id) => id.toLowerCase() !== RESERVED_LOGIN_ID, t('errors.idReserved')),
            email: hasEmail ? z.email(t('errors.emailInvalid')) : z.string(),
            name: z
                .string()
                .min(1, t('errors.nameRequired'))
                .max(DISPLAY_NAME_MAX_LENGTH, t('errors.nameMax', { max: DISPLAY_NAME_MAX_LENGTH })),
            password: z
                .string()
                .min(PASSWORD_MIN_LENGTH, t('errors.passwordMin', { min: PASSWORD_MIN_LENGTH }))
                .max(PASSWORD_MAX_LENGTH, t('errors.passwordMax', { max: PASSWORD_MAX_LENGTH })),
            passwordConfirm: z.string(),
        })
        .refine(({ password, passwordConfirm }) => password === passwordConfirm, {
            path: ['passwordConfirm'],
            message: t('errors.passwordMismatch'),
        })
    const { register, handleSubmit, formState } = useForm<NewAccountValues>({
        resolver: zodResolver(schema),
        defaultValues: { id: '', email: '', name: defaultName, password: '', passwordConfirm: '' },
    })

    const { errors } = formState
    const serverErrorId = `${formId}-server-error`
    const serverError = isPending ? null : errorMessage
    const passwordLabels = { showLabel: t('showPassword'), hideLabel: t('hidePassword') }

    const getFieldProps = (field: keyof NewAccountValues) => ({ htmlFor: `${formId}-${field}`, error: errors[field]?.message })

    const getInputProps = (field: keyof NewAccountValues) => ({
        'id': `${formId}-${field}`,
        'aria-invalid': Boolean(errors[field]),
        'aria-describedby': joinIds(Boolean(errors[field]) && `${formId}-${field}-error`, serverError !== null && serverErrorId),
        ...register(field),
    })

    const submitValues = (values: NewAccountValues) => {
        if (!isPending && !isLocked) onSubmit(values)
    }

    return (
        <form
            data-slot='new-account-form'
            method='post'
            noValidate
            className='flex flex-col gap-4'
            onKeyDown={preventComposingEnter}
            onSubmit={handleSubmit(submitValues)}>
            <FieldGroup>
                <FormField label={t('fields.id')} {...getFieldProps('id')}>
                    <Input autoComplete='username' autoCapitalize='none' spellCheck={false} {...getInputProps('id')} />
                </FormField>
                {hasEmail ? (
                    <FormField label={t('fields.email')} {...getFieldProps('email')}>
                        <Input type='email' autoComplete='email' autoCapitalize='none' spellCheck={false} {...getInputProps('email')} />
                    </FormField>
                ) : null}
                <FormField label={t('fields.displayName')} {...getFieldProps('name')}>
                    <Input autoComplete='nickname' {...getInputProps('name')} />
                </FormField>
                <FormField label={t('fields.password')} {...getFieldProps('password')}>
                    <PasswordInput autoComplete='new-password' {...passwordLabels} {...getInputProps('password')} />
                </FormField>
                <FormField label={t('fields.passwordConfirm')} {...getFieldProps('passwordConfirm')}>
                    <PasswordInput autoComplete='new-password' {...passwordLabels} {...getInputProps('passwordConfirm')} />
                </FormField>
            </FieldGroup>
            {serverError === null ? null : (
                <ActionAlert
                    id={serverErrorId}
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('signupFailed')}
                    description={serverError}
                    className='px-4 py-3.5'
                />
            )}
            <BusyButton type='submit' size='lg' isBusy={isPending} busyLabel={t('signingUp')} disabled={isLocked && !isPending}>
                {submitLabel}
            </BusyButton>
        </form>
    )
}
