'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { z } from 'zod'
import { Input } from '@sharpening/core/components/input'
import { useInviteMember } from '@entities/trip/trip/trip.query'
import { type MemberInviteInput, memberInviteSchema } from '@entities/trip/trip/trip.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { FORM_ISSUE_OPTIONS } from '@features/trip/form/form-issue'
import { ASSIGNABLE_ROLES } from '@features/trip/members-panel/member-role.constant'
import { BusyButton } from '@shared/ui/busy-button'
import { OptionSelect } from '@shared/ui/option-select'

export type InviteFormProps = { tripId: string }

const EMPTY_INVITE: MemberInviteInput = { email: '', role: 'editor' }

const getInviteIssueKey = (issue: z.core.$ZodRawIssue) =>
    issue.code === 'invalid_format' && issue.format === 'email' ? 'validation.emailInvalid' : FORM_ISSUE_OPTIONS.error(issue)

export const InviteForm: FC<InviteFormProps> = ({ tripId }) => {
    const formId = useId()
    const t = useTranslations('tripEditor.members')
    const { mutate, isPending } = useInviteMember(tripId)
    const { control, formState, handleSubmit, register, reset } = useForm<MemberInviteInput>({
        resolver: zodResolver(memberInviteSchema, { error: getInviteIssueKey }),
        defaultValues: EMPTY_INVITE,
    })

    const { errors } = formState

    const invite = (values: MemberInviteInput) => {
        if (!isPending) mutate(values, { onSuccess: () => reset() })
    }

    return (
        <form
            noValidate
            className='grid items-start gap-3 border-b border-border px-3.5 py-4 sm:grid-cols-[minmax(0,1fr)_--spacing(32)_auto]'
            onSubmit={handleSubmit(invite)}>
            <TripFormField label={t('email')} htmlFor={`${formId}-email`} error={errors.email?.message}>
                {(controlProps) => (
                    <Input {...controlProps} type='email' autoComplete='email' placeholder='trip@example.com' {...register('email')} />
                )}
            </TripFormField>
            <TripFormField label={t('role')} htmlFor={`${formId}-role`} error={errors.role?.message}>
                {(controlProps) => (
                    <Controller
                        control={control}
                        name='role'
                        render={({ field: { onChange, ...field } }) => (
                            <OptionSelect
                                {...controlProps}
                                {...field}
                                options={ASSIGNABLE_ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))}
                                onValueChange={onChange}
                            />
                        )}
                    />
                )}
            </TripFormField>
            <BusyButton
                type='submit'
                size='default'
                isBusy={isPending}
                busyLabel={t('saving')}
                icon={<UserPlus />}
                className='justify-self-start sm:mt-4.5'>
                {t('invite')}
            </BusyButton>
        </form>
    )
}
