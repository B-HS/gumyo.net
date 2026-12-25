'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { createPasswordSchema } from '@features/iidx-rank/auth/create-password-schema'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { PasswordInput } from '@shared/ui/password-input'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type SignUpValues = { name: string; email: string; password: string }
export type SignUpFormProps = {
    errorMessage: string | null
    isPending: boolean
    isLocked: boolean
    onSubmit: (values: SignUpValues) => void
}

const EMPTY_VALUES: SignUpValues = { name: '', email: '', password: '' }

export const SignUpForm: FC<SignUpFormProps> = ({ errorMessage, isPending, isLocked, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('auth')
    const schema = z.object({
        name: z.string().trim().min(1, t('nameRequired')),
        email: z.email({ error: t('emailInvalid') }),
        password: createPasswordSchema({ tooShort: t('passwordTooShort'), tooLong: t('passwordTooLong') }),
    })
    const { register, handleSubmit, formState } = useForm<SignUpValues>({ resolver: zodResolver(schema), defaultValues: EMPTY_VALUES })

    const { errors } = formState
    const nameId = `${formId}-name`
    const emailId = `${formId}-email`
    const passwordId = `${formId}-password`
    const serverErrorId = `${formId}-server-error`
    const serverError = isPending ? null : errorMessage

    const describe = (field: keyof SignUpValues, id: string) =>
        joinIds(Boolean(errors[field]) && `${id}-error`, serverError !== null && serverErrorId)

    const submitValues = (values: SignUpValues) => {
        if (!isPending && !isLocked) onSubmit(values)
    }

    return (
        <form
            data-slot='sign-up-form'
            method='post'
            noValidate
            className='flex flex-col gap-4'
            onKeyDown={preventComposingEnter}
            onSubmit={handleSubmit(submitValues)}>
            <FieldGroup>
                <FormField label={t('nameLabel')} htmlFor={nameId} error={errors.name?.message}>
                    <Input
                        id={nameId}
                        autoComplete='name'
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={describe('name', nameId)}
                        {...register('name')}
                    />
                </FormField>
                <FormField label={t('emailLabel')} htmlFor={emailId} error={errors.email?.message}>
                    <Input
                        id={emailId}
                        type='email'
                        autoComplete='email'
                        autoCapitalize='none'
                        spellCheck={false}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={describe('email', emailId)}
                        {...register('email')}
                    />
                </FormField>
                <FormField label={t('passwordLabel')} htmlFor={passwordId} error={errors.password?.message}>
                    <PasswordInput
                        id={passwordId}
                        autoComplete='new-password'
                        showLabel={t('showPassword')}
                        hideLabel={t('hidePassword')}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={describe('password', passwordId)}
                        {...register('password')}
                    />
                </FormField>
            </FieldGroup>
            {serverError === null ? null : (
                <ActionAlert
                    id={serverErrorId}
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('signUpFailed')}
                    description={serverError}
                    className='px-4 py-3.5'
                />
            )}
            <BusyButton type='submit' size='lg' isBusy={isPending} busyLabel={t('signingUp')} disabled={isLocked && !isPending}>
                {t('submitSignUp')}
            </BusyButton>
        </form>
    )
}
