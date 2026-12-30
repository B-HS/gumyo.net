'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Input } from '@sharpening/core/components/input'
import { PROFILE_NAME_MAX_LENGTH, PROFILE_NAME_MIN_LENGTH, ProfileNameSchema } from '@entities/iidx-rank/profile/profile.dto'
import { AuthSubmit } from '@features/auth/auth-submit'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

type NewAccountFormProps = {
    defaultName: string
    errorMessage: string | null
    isPending: boolean
    isLocked: boolean
    onSubmit: (name: string) => void
}

const schema = z.object({ name: ProfileNameSchema })

export const NewAccountForm: FC<NewAccountFormProps> = ({ defaultName, errorMessage, isPending, isLocked, onSubmit }) => {
    const id = useId()
    const t = useTranslations()
    const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schema), defaultValues: { name: defaultName } })

    const nameId = `${id}-name`
    const serverErrorId = `${id}-server-error`
    const serverError = isPending ? null : errorMessage
    const nameError = formState.errors.name && t('settings.nameError', { min: PROFILE_NAME_MIN_LENGTH, max: PROFILE_NAME_MAX_LENGTH })

    const submitValues = ({ name }: z.infer<typeof schema>) => {
        if (!isPending && !isLocked) onSubmit(name)
    }

    return (
        <form noValidate method='post' className='flex flex-col gap-4' onKeyDown={preventComposingEnter} onSubmit={handleSubmit(submitValues)}>
            <FormField label={t('auth.nameLabel')} htmlFor={nameId} error={nameError}>
                <Input
                    id={nameId}
                    autoComplete='nickname'
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={joinIds(Boolean(nameError) && `${nameId}-error`, serverError !== null && serverErrorId)}
                    {...register('name')}
                />
            </FormField>
            <AuthSubmit
                errorId={serverErrorId}
                errorTitle={t('auth.signUpFailed')}
                errorMessage={errorMessage}
                label={t('account.createSubmit')}
                pendingLabel={t('auth.signingUp')}
                isPending={isPending}
                isLocked={isLocked}
                variant='outline'
            />
        </form>
    )
}
