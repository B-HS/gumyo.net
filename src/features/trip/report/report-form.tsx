'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Textarea } from '@sharpening/core/components/textarea'
import { reportCreateSchema } from '@entities/trip/community/community.validate'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { REPORT_MEMO_MAX_LENGTH, REPORT_REASONS } from '@shared/trip/constants/community'
import { CharacterCount } from '@shared/ui/character-count'
import { DialogForm } from '@shared/ui/dialog-form'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const reportFormSchema = reportCreateSchema.pick({ reason: true, memo: true })

export type ReportFormValues = z.output<typeof reportFormSchema>

export type ReportFormProps = {
    reasonRef: RefObject<HTMLSelectElement | null>
    isPending: boolean
    onSubmit: (values: ReportFormValues) => void
}

export const ReportForm: FC<ReportFormProps> = ({ reasonRef, isPending, onSubmit }) => {
    const formId = useId()
    const t = useTranslations('community')
    const tUi = useTranslations('ui')
    const { control, formState, handleSubmit, register } = useForm<z.input<typeof reportFormSchema>, unknown, ReportFormValues>({
        resolver: zodResolver(reportFormSchema),
        defaultValues: { memo: '' },
    })
    const memo = useWatch({ control, name: 'memo' }) ?? ''

    const submitForm = () =>
        handleSubmit(
            (values) => onSubmit({ reason: values.reason, memo: values.memo || null }),
            () => reasonRef.current?.focus(),
        )()

    return (
        <DialogForm
            canSubmit
            isPending={isPending}
            submitLabel={t('moderation.report')}
            busyLabel={t('moderation.reporting')}
            cancelLabel={tUi('cancel')}
            onSubmit={submitForm}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <Controller
                    control={control}
                    name='reason'
                    render={({ field, fieldState }) => (
                        <TripFormField label={t('report.reasonLabel')} htmlFor={`${formId}-reason`} error={fieldState.error?.message}>
                            {(controlProps) => (
                                <OptionSelect
                                    {...controlProps}
                                    ref={reasonRef}
                                    options={REPORT_REASONS.map((value) => ({ value, label: t(`report.reasons.${value}`) }))}
                                    placeholder={t('report.reasonPlaceholder')}
                                    value={field.value ?? ''}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                />
                            )}
                        </TripFormField>
                    )}
                />
                <TripFormField
                    label={t('report.memoLabel')}
                    htmlFor={`${formId}-memo`}
                    labelAside={<CharacterCount length={memo.length} maxLength={REPORT_MEMO_MAX_LENGTH} />}
                    error={formState.errors.memo?.message}>
                    {(controlProps) => (
                        <Textarea
                            {...controlProps}
                            className='min-h-24'
                            maxLength={REPORT_MEMO_MAX_LENGTH}
                            placeholder={t('report.memoPlaceholder')}
                            {...register('memo')}
                        />
                    )}
                </TripFormField>
            </ScrollFrame>
        </DialogForm>
    )
}
