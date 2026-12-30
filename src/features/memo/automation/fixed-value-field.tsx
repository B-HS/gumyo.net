'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { GivenValue } from '@entities/memo/automation/automation.schema'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import { toDay } from '@entities/memo/database/row-period'
import { createOptionValue, hasOptions, readOptionIds, readPeople, readRelatedIds, readText } from '@entities/memo/database/row-value'
import { memoValueSchema } from '@entities/memo/database/value.schema'
import { RelationPicker } from '@features/memo/database/relation-picker'
import { useMe } from '@features/memo/database/use-me'
import { usePeople } from '@features/memo/people/people-context'
import { usePersonName } from '@features/memo/people/use-person-name'
import { ChoiceChips } from '@features/memo/row-filter/choice-chips'
import { DateInput } from '@shared/ui/date-input'
import { OptionSelect } from '@shared/ui/option-select'

type FixedValueFieldProps = {
    property: MemoProperty
    given: GivenValue
    label: string
    /** Offers to give nothing, for a value that need not be there. */
    noneLabel?: string
    onChange: (given: GivenValue) => void
}

const NOTHING = ''

/** A value that is the same every time, in the way that goes with the type of its property. */
export const FixedValueField: FC<FixedValueFieldProps> = ({ property, given, label, noneLabel, onChange }) => {
    const t = useTranslations('memo')
    const me = useMe()
    const people = usePeople()
    const namePerson = usePersonName()

    const value = memoValueSchema.safeParse(given).data ?? null
    const { type, options } = property

    if (hasOptions(property)) {
        const chosen = readOptionIds(value)
        if (type === 'multi_select')
            return <ChoiceChips label={label} choices={options} chosen={chosen} onChange={(ids) => onChange({ multi_select: [...ids] })} />
        return (
            <OptionSelect
                aria-label={label}
                options={[
                    ...(noneLabel === undefined ? [] : [{ value: NOTHING, label: noneLabel }]),
                    ...options.map(({ id, name }) => ({ value: id, label: name })),
                ]}
                value={chosen[0] ?? NOTHING}
                onValueChange={(id) => onChange(id === NOTHING ? null : createOptionValue(type, [id]))}
            />
        )
    }
    switch (type) {
        case 'checkbox':
            return (
                <OptionSelect
                    aria-label={label}
                    options={[
                        { value: 'true', label: t('database.checked') },
                        { value: 'false', label: t('database.unchecked') },
                    ]}
                    value={value !== null && 'checkbox' in value && value.checkbox ? 'true' : 'false'}
                    onValueChange={(next) => onChange({ checkbox: next === 'true' })}
                />
            )
        case 'number':
            return (
                <Input
                    type='number'
                    step='any'
                    aria-label={label}
                    value={value !== null && 'number' in value ? value.number : ''}
                    onChange={({ target }) => onChange(Number.isNaN(target.valueAsNumber) ? null : { number: target.valueAsNumber })}
                    className='font-mono tabular-nums'
                />
            )
        case 'date':
            return (
                <DateInput
                    ariaLabel={label}
                    value={value !== null && 'date' in value ? toDay(value.date.from) : null}
                    clearLabel={noneLabel}
                    onChange={(day) => onChange({ date: { from: day, to: null, timeZone: null } })}
                    onClear={noneLabel === undefined ? undefined : () => onChange(null)}
                />
            )
        case 'person': {
            const chosen = readPeople(value)
            const ids = [...new Set([...(me === null ? [] : [me]), ...people.map(({ id }) => id), ...chosen])]
            return (
                <ChoiceChips
                    label={label}
                    choices={ids.map((id) => ({ id, name: namePerson(id) }))}
                    chosen={chosen}
                    onChange={(next) => onChange({ person: [...next] })}
                />
            )
        }
        case 'relation':
            return (
                <div className='border border-border'>
                    <RelationPicker
                        property={property}
                        value={value}
                        initialQuery=''
                        onChange={(next) => onChange({ relation: readRelatedIds(next) })}
                    />
                </div>
            )
        default:
            return (
                <Input
                    aria-label={label}
                    autoComplete='off'
                    value={readText(value)}
                    onChange={({ target }) => {
                        if (type === 'url') onChange({ url: target.value })
                        else if (type === 'email') onChange({ email: target.value })
                        else if (type === 'phone') onChange({ phone: target.value })
                        else onChange({ text: target.value })
                    }}
                />
            )
    }
}
