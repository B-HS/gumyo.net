'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { welcomeFormSchema, type WelcomeFormValues } from '@entities/trip/auth/welcome.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { Link } from '@shared/i18n/navigation'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@shared/trip/constants/auth'
import { translateMessage } from '@shared/trip/lib/message-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { CheckboxField } from '@shared/ui/checkbox-field'

export type WelcomeFormProps = {
    errorMessage: string | null
    isPending: boolean
    onSubmit: (values: WelcomeFormValues) => void
}

const EMPTY_VALUES: WelcomeFormValues = { username: '', acceptTerms: false, acceptPrivacy: false }

const CONSENTS = [
    { name: 'acceptTerms', label: 'termsAgreement', link: 'termsLink', href: '/terms' },
    { name: 'acceptPrivacy', label: 'privacyAgreement', link: 'privacyLink', href: '/privacy' },
] as const

/**
 * Asks a newcomer for a username and the two consents. The documents open in a new tab, so what was typed stays. `errorMessage` is the server error. It is hidden while `isPending`, so the same message is announced again when it returns.
 */
export const WelcomeForm: FC<WelcomeFormProps> = ({ errorMessage, isPending, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('auth.welcome')
    const tMessage = useTranslations()
    const { control, formState, handleSubmit, register } = useForm<WelcomeFormValues>({
        resolver: zodResolver(welcomeFormSchema),
        defaultValues: EMPTY_VALUES,
    })

    const submitValues = (values: WelcomeFormValues) => {
        if (!isPending) onSubmit(values)
    }

    return (
        <form method='post' noValidate className='flex flex-col gap-4' onSubmit={handleSubmit(submitValues)}>
            <FieldGroup>
                <TripFormField
                    label={t('usernameLabel')}
                    htmlFor={`${formId}-username`}
                    hint={t('usernameHint', { min: USERNAME_MIN_LENGTH, max: USERNAME_MAX_LENGTH })}
                    error={formState.errors.username?.message}>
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
                                    <Link className='underline' href={href} target='_blank'>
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
