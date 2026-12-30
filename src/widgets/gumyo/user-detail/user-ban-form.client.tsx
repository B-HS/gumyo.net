'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type RefObject, useId } from 'react'
import { useController, useForm } from 'react-hook-form'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { Textarea } from '@sharpening/core/components/textarea'
import { BAN_PERIODS, userBanFormSchema, type BanPeriod, type UserBanFormValues } from '@widgets/gumyo/user-detail/user-ban-dialog.schema'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { getTodayDateOnly, toDateOnly } from '@shared/lib/date-only'
import { DateInput } from '@shared/ui/date-input'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type UserBanFormProps = {
    reasonRef: RefObject<HTMLTextAreaElement | null>
    isPending: boolean
    onSubmit: (values: UserBanFormValues) => void
}

const PERIOD_LABEL = {
    '1d': '1일',
    '7d': '7일',
    '30d': '30일',
    'forever': '무기한',
    'date': '날짜 지정',
} as const satisfies Record<BanPeriod, string>

const isPastDay = (date: Date) => toDateOnly(date) < getTodayDateOnly(KST_TIME_ZONE)

export const UserBanForm: FC<UserBanFormProps> = ({ reasonRef, isPending, onSubmit }) => {
    const id = useId()
    const { control, handleSubmit } = useForm<UserBanFormValues>({
        resolver: zodResolver(userBanFormSchema),
        defaultValues: { reason: '', period: '7d', date: null },
    })
    const { field: reason } = useController({ control, name: 'reason' })
    const { field: period } = useController({ control, name: 'period' })
    const {
        field: { ref: dateRef, value: date, onChange: handleDateChange },
        fieldState: dateState,
    } = useController({ control, name: 'date' })

    const reasonId = `${id}-reason`
    const periodLabelId = `${id}-period`
    const dateId = `${id}-date`
    const dateError = dateState.error?.message

    return (
        <DialogForm
            submitLabel='차단'
            cancelLabel='취소'
            busyLabel='차단하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit(onSubmit)()}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label='사유' htmlFor={reasonId} labelAside='선택'>
                    <Textarea
                        ref={reasonRef}
                        id={reasonId}
                        name={reason.name}
                        value={reason.value}
                        onBlur={reason.onBlur}
                        onChange={reason.onChange}
                    />
                </FormField>
                <Field>
                    <FieldLabel id={periodLabelId} asChild>
                        <span>기간</span>
                    </FieldLabel>
                    <RadioGroup
                        value={period.value}
                        aria-labelledby={periodLabelId}
                        onValueChange={period.onChange}
                        onBlur={period.onBlur}
                        className='grid-cols-2 sm:grid-cols-3'>
                        {BAN_PERIODS.map((value) => (
                            <label
                                key={value}
                                className='flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap tabular-nums transition-colors hover:bg-muted/60 has-data-[state=checked]:bg-muted/60'>
                                <RadioGroupItem value={value} />
                                {PERIOD_LABEL[value]}
                            </label>
                        ))}
                    </RadioGroup>
                </Field>
                {period.value === 'date' ? (
                    <FormField label='차단이 끝나는 날' htmlFor={dateId} hint='한국 시각으로 그날이 끝날 때까지 차단합니다.' error={dateError}>
                        <DateInput
                            ref={dateRef}
                            id={dateId}
                            ariaLabel='차단이 끝나는 날'
                            value={date}
                            isDateDisabled={isPastDay}
                            aria-invalid={dateError ? true : undefined}
                            aria-describedby={dateError ? `${dateId}-hint ${dateId}-error` : `${dateId}-hint`}
                            onChange={handleDateChange}
                        />
                    </FormField>
                ) : null}
            </ScrollFrame>
        </DialogForm>
    )
}
