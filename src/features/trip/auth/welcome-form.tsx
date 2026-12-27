'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { welcomeFormSchema, type WelcomeFormValues } from '@entities/trip/auth/welcome.validate'
import { ConsentFields } from '@features/trip/auth/consent-fields'
import { ConsentSubmit, type ConsentSubmitProps } from '@features/trip/auth/consent-submit'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@shared/trip/constants/auth'

export type WelcomeFormProps = Omit<ConsentSubmitProps, 'label'> & { onSubmit: (values: WelcomeFormValues) => void }

const EMPTY_VALUES: WelcomeFormValues = { username: '', acceptTerms: false, acceptPrivacy: false }

/** Asks a newcomer for a username and the two consents. */
export const WelcomeForm: FC<WelcomeFormProps> = ({ errorMessage, isPending, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('auth.welcome')
    const form = useForm<WelcomeFormValues>({ resolver: zodResolver(welcomeFormSchema), defaultValues: EMPTY_VALUES })

    const submitValues = (values: WelcomeFormValues) => {
        if (!isPending) onSubmit(values)
    }

    return (
        <FormProvider {...form}>
            <form method='post' noValidate className='flex flex-col gap-4' onSubmit={form.handleSubmit(submitValues)}>
                <FieldGroup>
                    <TripFormField
                        label={t('usernameLabel')}
                        htmlFor={`${formId}-username`}
                        hint={t('usernameHint', { min: USERNAME_MIN_LENGTH, max: USERNAME_MAX_LENGTH })}
                        error={form.formState.errors.username?.message}>
                        {(controlProps) => (
                            <Input
                                {...controlProps}
                                autoComplete='username'
                                autoCapitalize='none'
                                spellCheck={false}
                                placeholder='trip'
                                {...form.register('username')}
                            />
                        )}
                    </TripFormField>
                    <ConsentFields />
                </FieldGroup>
                <ConsentSubmit label={t('submit')} errorMessage={errorMessage} isPending={isPending} />
            </form>
        </FormProvider>
    )
}
