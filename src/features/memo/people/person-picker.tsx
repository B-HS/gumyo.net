'use client'

import type { FC } from 'react'
import { readPeople } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { OptionPicker } from '@features/memo/database/option-picker'
import { useMe } from '@features/memo/database/use-me'
import { usePeople } from '@features/memo/people/people-context'
import { usePersonName } from '@features/memo/people/use-person-name'

type PersonPickerProps = { label: string; value: MemoValue | null; initialQuery: string; onChange: (value: MemoValue | null) => void }

/** Chooses people for a row. Somebody who no longer sees the database stays until they are taken out. */
export const PersonPicker: FC<PersonPickerProps> = ({ label, value, initialQuery, onChange }) => {
    const me = useMe()
    const people = usePeople()
    const namePerson = usePersonName()

    const chosenIds = readPeople(value)
    const ids = [...new Set([...(me === null ? [] : [me]), ...people.map(({ id }) => id), ...chosenIds])]

    const toggle = (id: string) => {
        const next = chosenIds.includes(id) ? chosenIds.filter((other) => other !== id) : [...chosenIds, id]
        onChange(next.length === 0 ? null : { person: next })
    }

    return (
        <OptionPicker
            kind='people'
            label={label}
            options={ids.map((id) => ({ id, name: namePerson(id) }))}
            chosenIds={chosenIds}
            initialQuery={initialQuery}
            onToggle={toggle}
        />
    )
}
