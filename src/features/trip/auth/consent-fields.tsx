'use client'
'use no memo'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { ConsentFormValues } from '@entities/trip/auth/welcome.validate'
import { Link } from '@shared/i18n/navigation'
import { translateMessage } from '@shared/trip/lib/message-key'
import { CheckboxField } from '@shared/ui/checkbox-field'

const CONSENTS = [
    { name: 'acceptTerms', label: 'termsAgreement', link: 'termsLink', href: '/terms' },
    { name: 'acceptPrivacy', label: 'privacyAgreement', link: 'privacyLink', href: '/privacy' },
] as const

/** The two consents of the form around it. The documents open in a new tab, so what was typed stays. */
export const ConsentFields: FC = () => {
    const t = useTranslations('auth.welcome')
    const tMessage = useTranslations()
    const { control } = useFormContext<ConsentFormValues>()

    return CONSENTS.map(({ name, label, link, href }) => (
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
    ))
}
