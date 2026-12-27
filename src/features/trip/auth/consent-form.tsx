'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { FieldGroup } from '@sharpening/core/components/field'
import { consentFormSchema, type ConsentFormValues } from '@entities/trip/auth/welcome.validate'
import { ConsentFields } from '@features/trip/auth/consent-fields'
import { ConsentSubmit, type ConsentSubmitProps } from '@features/trip/auth/consent-submit'

export type ConsentFormProps = Omit<ConsentSubmitProps, 'label'> & { onSubmit: () => void }

const EMPTY_VALUES: ConsentFormValues = { acceptTerms: false, acceptPrivacy: false }

/** Asks somebody with a profile for the two consents again after the documents changed. */
export const ConsentForm: FC<ConsentFormProps> = ({ errorMessage, isPending, onSubmit }) => {
    const t = useTranslations('auth.consent')
    const form = useForm<ConsentFormValues>({ resolver: zodResolver(consentFormSchema), defaultValues: EMPTY_VALUES })

    const submitValues = () => {
        if (!isPending) onSubmit()
    }

    return (
        <FormProvider {...form}>
            <form method='post' noValidate className='flex flex-col gap-4' onSubmit={form.handleSubmit(submitValues)}>
                <FieldGroup>
                    <ConsentFields />
                </FieldGroup>
                <ConsentSubmit label={t('submit')} errorMessage={errorMessage} isPending={isPending} />
            </form>
        </FormProvider>
    )
}
