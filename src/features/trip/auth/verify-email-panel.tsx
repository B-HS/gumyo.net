'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Alert, AlertDescription } from '@sharpening/core/components/alert'
import { Input } from '@sharpening/core/components/input'
import { Typography } from '@sharpening/core/components/typography'
import { signupSchema } from '@entities/trip/auth/auth.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'

export type VerifyEmailPanelProps = {
    errorMessage: string | null
    isPending: boolean
    isSent: boolean
    onSubmit: (email: string) => void
}

const schema = z.object({ email: signupSchema.shape.email })

/** Form that asks for another verification mail. The result of the last request is hidden while `isPending`. */
export const VerifyEmailPanel: FC<VerifyEmailPanelProps> = ({ errorMessage, isPending, isSent, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('verification')
    const { formState, handleSubmit, register } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } })

    const titleId = `${formId}-title`

    const submitValues = ({ email }: z.infer<typeof schema>) => {
        if (!isPending) onSubmit(email)
    }

    return (
        <form method='post' noValidate aria-labelledby={titleId} className='flex flex-col gap-4' onSubmit={handleSubmit(submitValues)}>
            <Typography asChild variant='h3'>
                <h2 id={titleId}>{t('resendTitle')}</h2>
            </Typography>
            <TripFormField label={t('emailLabel')} htmlFor={`${formId}-email`} error={formState.errors.email?.message}>
                {(controlProps) => (
                    <Input {...controlProps} type='email' autoComplete='email' placeholder={t('emailPlaceholder')} {...register('email')} />
                )}
            </TripFormField>
            {isSent && !isPending ? (
                <Alert variant='success' role='status' className='px-4 py-3.5'>
                    <AlertDescription>{t('sent')}</AlertDescription>
                </Alert>
            ) : null}
            {errorMessage === null || isPending ? null : (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={t('sendFailed')}
                    description={errorMessage}
                    className='px-4 py-3.5'
                />
            )}
            <BusyButton type='submit' size='lg' isBusy={isPending} busyLabel={t('sending')}>
                {t('resend')}
            </BusyButton>
        </form>
    )
}
