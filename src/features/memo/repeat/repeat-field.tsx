'use client'

import { useTranslations } from 'next-intl'
import { type FC, type Ref, useId } from 'react'
import { createRepeat, findRepeatChoice, REPEAT_CHOICES, type RepeatChoice } from '@entities/memo/reminder/reminder-choices'
import type { MemoRepeat } from '@entities/memo/reminder/reminder.schema'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

type RepeatFieldProps<Repeat extends MemoRepeat | null> = {
    ref?: Ref<HTMLSelectElement>
    repeat: Repeat
    onChange: (repeat: Repeat) => void
}

type RepeatChoiceFieldProps = {
    ref?: Ref<HTMLSelectElement>
    repeat: MemoRepeat | null
    hasNone: boolean
    onChange: (repeat: MemoRepeat | null) => void
}

const NONE = 'none'
/** What another app has chosen. It can be kept, but not chosen. */
const OTHER = 'other'

const RepeatChoiceField: FC<RepeatChoiceFieldProps> = ({ ref, repeat, hasNone, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')

    const choice = repeat === null ? NONE : (findRepeatChoice(repeat) ?? OTHER)

    const handleChange = (next: RepeatChoice | typeof NONE | typeof OTHER) => {
        if (next !== OTHER) onChange(next === NONE ? null : createRepeat(next))
    }

    return (
        <FormField label={t('reminderRepeat')} htmlFor={id}>
            <OptionSelect
                ref={ref}
                id={id}
                value={choice}
                defaultOption={hasNone ? NONE : undefined}
                options={[
                    ...(hasNone ? [{ value: NONE, label: t('repeatNone') } as const] : []),
                    ...REPEAT_CHOICES.map((value) => ({ value, label: t(`repeat.${value}`) })),
                    ...(choice === OTHER ? [{ value: OTHER, label: t('repeatOther') } as const] : []),
                ]}
                onValueChange={handleChange}
            />
        </FormField>
    )
}

/** How often something comes again, or that it does not. */
export const RepeatField: FC<RepeatFieldProps<MemoRepeat | null>> = (props) => <RepeatChoiceField {...props} hasNone />

/** How often something comes again that always does. */
export const RequiredRepeatField: FC<RepeatFieldProps<MemoRepeat>> = ({ onChange, ...props }) => (
    <RepeatChoiceField {...props} hasNone={false} onChange={(repeat) => repeat !== null && onChange(repeat)} />
)
