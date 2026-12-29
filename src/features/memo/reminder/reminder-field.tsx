'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import {
    createReminder,
    createRepeat,
    DAY_LEADS,
    findLead,
    findRepeatChoice,
    type ReminderLead,
    REPEAT_CHOICES,
    type RepeatChoice,
    TIMED_LEADS,
} from '@entities/memo/reminder/reminder-choices'
import type { MemoReminder } from '@entities/memo/reminder/reminder.schema'
import { usePushOffer } from '@features/memo/push/use-push-offer'
import { useReminderZone } from '@features/memo/reminder/use-reminder-zone'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type ReminderFieldProps = {
    reminder: MemoReminder | null
    /** Days without a time ring at nine in the morning. */
    hasTime: boolean
    isDisabled?: boolean
    onChange: (reminder: MemoReminder | null) => void
}

const NONE = 'none'
/** What another app has chosen. It can be kept, but not chosen. */
const OTHER = 'other'

/** When a date tells the user of itself, and how often. */
export const ReminderField: FC<ReminderFieldProps> = ({ reminder, hasTime, isDisabled = false, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')
    const { settle } = useReminderZone()
    const { offer } = usePushOffer()

    const leadOptions: readonly { value: ReminderLead; label: string }[] = hasTime
        ? TIMED_LEADS.map((value) => ({ value, label: t(`reminderBefore.${value}`) }))
        : DAY_LEADS.map((value) => ({ value, label: t(`reminderMorning.${value}`) }))
    const lead = reminder === null ? NONE : (findLead(reminder.before, hasTime ? TIMED_LEADS : DAY_LEADS) ?? OTHER)
    const repeat = reminder?.repeat ?? null
    const repeatChoice = repeat === null ? NONE : (findRepeatChoice(repeat) ?? OTHER)

    const handleLead = (next: ReminderLead | typeof NONE | typeof OTHER) => {
        if (next === OTHER) return
        if (next === NONE) {
            onChange(null)
            return
        }
        settle()
        offer()
        onChange(reminder === null ? createReminder(next) : { ...reminder, before: next })
    }

    const handleRepeat = (next: RepeatChoice | typeof NONE | typeof OTHER) => {
        if (reminder === null || next === OTHER) return
        onChange({ ...reminder, repeat: next === NONE ? null : createRepeat(next) })
    }

    return (
        <>
            <FormField label={t('reminder')} htmlFor={`${id}-lead`}>
                <OptionSelect
                    id={`${id}-lead`}
                    value={lead}
                    disabled={isDisabled}
                    defaultOption={NONE}
                    options={[
                        { value: NONE, label: t('reminderNone') },
                        ...leadOptions,
                        ...(lead === OTHER ? [{ value: OTHER, label: t('reminderOther') } as const] : []),
                    ]}
                    onValueChange={handleLead}
                />
            </FormField>
            {reminder === null ? null : (
                <FormField label={t('reminderRepeat')} htmlFor={`${id}-repeat`}>
                    <OptionSelect
                        id={`${id}-repeat`}
                        value={repeatChoice}
                        defaultOption={NONE}
                        options={[
                            { value: NONE, label: t('repeatNone') },
                            ...REPEAT_CHOICES.map((value) => ({ value, label: t(`repeat.${value}`) })),
                            ...(repeatChoice === OTHER ? [{ value: OTHER, label: t('repeatOther') } as const] : []),
                        ]}
                        onValueChange={handleRepeat}
                    />
                </FormField>
            )}
        </>
    )
}
