'use client'

import { type ChangeEvent, type FC, useId, useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { fromDateOnly } from '@shared/lib/date-only'
import { getAge, toDateInputValue, toJapaneseEraDate } from '@shared/rirekisyo/lib/japanese-era'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { FormField } from '@shared/ui/form-field'

const { label, preview } = RIREKISYO_MESSAGES.form.birthday
const FIRST_COMPLETE_YEAR = 1000

/**
 * Picks a western date and stores it in the Japanese era with the age of today.
 * A year that is still being typed, such as `0019`, stays in the input only. An emptied input keeps the stored date.
 */
export const BirthdayField: FC = () => {
    const [draft, setDraft] = useState<string | null>(null)

    const id = useId()
    const { control, setValue } = useFormContext<DocumentFormValues>()
    const [year, month, day, age] = useWatch({
        control,
        name: ['resume.birthday_year', 'resume.birthday_month', 'resume.birthday_day', 'resume.age'],
    })

    const handleChange = ({ target: { value } }: ChangeEvent<HTMLInputElement>) => {
        const birthday = fromDateOnly(value)
        const isComplete = birthday !== undefined && birthday.getFullYear() >= FIRST_COMPLETE_YEAR
        setDraft(value === '' || isComplete ? null : value)
        if (!isComplete) return

        const era = toJapaneseEraDate(birthday)
        setValue('resume.birthday_year', era.eraYear, { shouldDirty: true })
        setValue('resume.birthday_month', era.month, { shouldDirty: true })
        setValue('resume.birthday_day', era.day, { shouldDirty: true })
        setValue('resume.age', String(getAge(birthday)), { shouldDirty: true })
    }

    return (
        <FormField label={label} htmlFor={id} hint={year === '' ? undefined : preview({ year, month, day, age })}>
            <Input
                id={id}
                type='date'
                value={draft ?? toDateInputValue(year, month, day) ?? ''}
                aria-describedby={year === '' ? undefined : `${id}-hint`}
                onChange={handleChange}
                onBlur={() => setDraft(null)}
            />
        </FormField>
    )
}
