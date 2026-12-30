'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useRef, useState } from 'react'
import type { MemoSchedule } from '@entities/memo/notification/notification.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createRepeat, findRepeatChoice, REPEAT_CHOICES, type RepeatChoice } from '@entities/memo/reminder/reminder-choices'
import { useTemplateName } from '@features/memo/database/use-template-name'
import { useTemplateRules } from '@features/memo/reminder/use-template-rules'
import { formatLocalDateTime } from '@shared/lib/date'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { DateInput } from '@shared/ui/date-input'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { TimeSelect } from '@shared/ui/time-select'

type TemplateRepeatDialogProps = { template: MemoPage; onOpenChange: (isOpen: boolean) => void }

type TemplateRepeatFormProps = {
    rule: MemoSchedule | null
    firstRef: RefObject<HTMLSelectElement | null>
    isPending: boolean
    onSubmit: (rule: { startsAt: string; timeZone: string; repeat: ReturnType<typeof createRepeat> } | null) => void
}

const NONE = 'none'
/** What another app has chosen. It can be kept, but not chosen. */
const OTHER = 'other'
const FIRST_TIME = '09:00'
const DAY_LENGTH = 10
const MINUTE_STEP = 5
const SKELETON_COUNT = 2

const readChoice = (rule: MemoSchedule | null) => {
    if (rule === null) return NONE
    return (rule.repeat === null ? null : findRepeatChoice(rule.repeat)) ?? OTHER
}

const TemplateRepeatForm: FC<TemplateRepeatFormProps> = ({ rule, firstRef, isPending, onSubmit }) => {
    const id = useId()
    const start = rule === null ? null : formatLocalDateTime(rule.startsAt)
    const [choice, setChoice] = useState<RepeatChoice | typeof NONE | typeof OTHER>(readChoice(rule))
    const [day, setDay] = useState(() => start?.slice(0, DAY_LENGTH) ?? addDaysToDateOnly(toDateOnly(new Date()), 1))
    const [time, setTime] = useState(start?.slice(-FIRST_TIME.length) ?? FIRST_TIME)

    const t = useTranslations('memo')

    const submit = () => {
        const kept = rule?.repeat ?? null
        const repeat = choice === NONE || choice === OTHER ? kept : createRepeat(choice)
        if (choice === NONE || repeat === null) {
            onSubmit(null)
            return
        }
        onSubmit({
            startsAt: new Date(`${day}T${time}:00`).toISOString(),
            timeZone: getLocalTimeZone(),
            repeat,
        })
    }

    return (
        <DialogForm submitLabel={t('templateRepeatSave')} cancelLabel={t('cancel')} canSubmit isPending={isPending} onSubmit={submit}>
            <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                <FormField label={t('reminderRepeat')} htmlFor={`${id}-repeat`}>
                    <OptionSelect
                        ref={firstRef}
                        id={`${id}-repeat`}
                        value={choice}
                        defaultOption={NONE}
                        options={[
                            { value: NONE, label: t('repeatNone') },
                            ...REPEAT_CHOICES.map((value) => ({ value, label: t(`repeat.${value}`) })),
                            ...(choice === OTHER ? [{ value: OTHER, label: t('repeatOther') } as const] : []),
                        ]}
                        onValueChange={setChoice}
                    />
                </FormField>
                {choice === NONE ? null : (
                    <FormField label={t('templateRepeatStart')} htmlFor={`${id}-day`} hint={t('templateRepeatHint')}>
                        <div className='flex items-center gap-2'>
                            <DateInput id={`${id}-day`} ariaLabel={t('templateRepeatDay')} value={day} onChange={setDay} className='flex-1' />
                            <TimeSelect
                                value={time}
                                labels={{ hour: t('database.hour'), minute: t('database.minute') }}
                                minuteStep={MINUTE_STEP}
                                onChange={setTime}
                            />
                        </div>
                    </FormField>
                )}
            </ScrollFrame>
        </DialogForm>
    )
}

/** Lets a template make a row by itself from time to time. */
export const TemplateRepeatDialog: FC<TemplateRepeatDialogProps> = ({ template, onOpenChange }) => {
    const firstRef = useRef<HTMLSelectElement>(null)

    const t = useTranslations('memo')
    const getTemplateName = useTemplateName()
    const { isPending: isReading, findRule, saveRule } = useTemplateRules()

    return (
        <SubmitDialog
            slot='template-repeat-dialog'
            open
            title={t('templateRepeatTitle')}
            description={t('templateRepeatDescription', { name: getTemplateName(template) })}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) =>
                isReading ? (
                    <ListSkeleton label={t('templateRepeatTitle')} count={SKELETON_COUNT} />
                ) : (
                    <TemplateRepeatForm
                        rule={findRule(template.id)}
                        firstRef={firstRef}
                        isPending={isPending}
                        onSubmit={(rule) => submit(saveRule(template.id, rule))}
                    />
                )
            }
        </SubmitDialog>
    )
}
