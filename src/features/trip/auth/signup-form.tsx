'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { type SignupFormValues, signupWithConsentSchema } from '@entities/trip/auth/auth.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { Link } from '@shared/i18n/navigation'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@shared/trip/constants/auth'
import { translateMessage } from '@shared/trip/lib/message-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { PasswordInput } from '@shared/ui/password-input'

export type SignupFormProps = {
    errorMessage: string | null
    isPending: boolean
    onSubmit: (values: SignupFormValues) => void
}

const EMPTY_VALUES: SignupFormValues = {
    username: '',
    email: '',
    password: '',
    passwordConfirm: '',
    acceptTerms: false,
    acceptPrivacy: false,
}

const CONSENTS = [
    { name: 'acceptTerms', label: 'termsAgreement', link: 'termsLink', href: '/terms' },
    { name: 'acceptPrivacy', label: 'privacyAgreement', link: 'privacyLink', href: '/privacy' },
] as const

/**
 * Sign-up form with the two consents. `errorMessage` is the server error. It is hidden while `isPending`, so the same message is announced again when it returns.
 */
export const SignupForm: FC<SignupFormProps> = ({ errorMessage, isPending, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('auth.signup')
    const tMessage = useTranslations()
    const { control, formState, handleSubmit, register } = useForm<SignupFormValues>({
        resolver: zodResolver(signupWithConsentSchema),
        defaultValues: EMPTY_VALUES,
    })

    const { errors } = formState
    const passwordLabels = { showLabel: t('showPassword'), hideLabel: t('hidePassword') }

    const submitValues = (values: SignupFormValues) => {
        if (!isPending) onSubmit(values)
    }

    return (
        <form method='post' noValidate className='flex flex-col gap-4' onSubmit={handleSubmit(submitValues)}>
            <FieldGroup>
                <TripFormField
                    label={t('usernameLabel')}
                    htmlFor={`${formId}-username`}
                    hint={t('usernameHint', { min: USERNAME_MIN_LENGTH, max: USERNAME_MAX_LENGTH })}
                    error={errors.username?.message}>
                    {(controlProps) => (
                        <Input
                            {...controlProps}
                            autoComplete='username'
                            autoCapitalize='none'
                            spellCheck={false}
                            placeholder='trip'
                            {...register('username')}
                        />
                    )}
                </TripFormField>
                <TripFormField label={t('emailLabel')} htmlFor={`${formId}-email`} error={errors.email?.message}>
                    {(controlProps) => (
                        <Input {...controlProps} type='email' autoComplete='email' placeholder='trip@example.com' {...register('email')} />
                    )}
                </TripFormField>
                <TripFormField label={t('passwordLabel')} htmlFor={`${formId}-password`} error={errors.password?.message}>
                    {(controlProps) => <PasswordInput {...controlProps} {...passwordLabels} autoComplete='new-password' {...register('password')} />}
                </TripFormField>
                <TripFormField label={t('passwordConfirmLabel')} htmlFor={`${formId}-password-confirm`} error={errors.passwordConfirm?.message}>
                    {(controlProps) => (
                        <PasswordInput {...controlProps} {...passwordLabels} autoComplete='new-password' {...register('passwordConfirm')} />
                    )}
                </TripFormField>
                {CONSENTS.map(({ name, label, link, href }) => (
                    <Controller
                        key={name}
                        control={control}
                        name={name}
                        render={({ field, fieldState }) => (
                            <CheckboxField
                                ref={field.ref}
                                label={t(label)}
                                description={
                                    <Link className='underline' href={href}>
                                        {t(link)}
                                    </Link>
                                }
                                error={fieldState.error?.message && translateMessage(tMessage, fieldState.error.message)}
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                onBlur={field.onBlur}
                            />
                        )}
                    />
                ))}
            </FieldGroup>
            {errorMessage === null || isPending ? null : (
                <ActionAlert variant='destructive' icon={<TriangleAlert />} description={errorMessage} className='px-4 py-3.5' />
            )}
            <BusyButton type='submit' size='lg' isBusy={isPending} busyLabel={t('submitting')}>
                {t('submit')}
            </BusyButton>
        </form>
    )
}
