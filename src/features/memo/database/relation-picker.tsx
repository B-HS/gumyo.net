'use client'

import type { FC } from 'react'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import { listRows } from '@entities/memo/database/database-parts'
import { readRelatedIds } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { OptionPicker } from '@features/memo/database/option-picker'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type RelationPickerProps = {
    property: MemoProperty
    value: MemoValue | null
    initialQuery: string
    onChange: (value: MemoValue | null) => void
    /** Nothing new is made where rows are only looked for. */
    canCreate?: boolean
    /** One row was all that there is room for. */
    onDone?: () => void
}

/** Chooses the rows that a relation leads to. The chosen ones come first, and a name that is not there makes a new row. */
export const RelationPicker: FC<RelationPickerProps> = ({ property: { name, config }, value, initialQuery, canCreate = false, onChange, onDone }) => {
    const { pages, sources } = useMemoState()
    const { createRow } = useRowCommands()
    const getName = usePageName()

    const target = sources.get(config.relation?.sourceId ?? '')
    const chosenIds = readRelatedIds(value)
    const rows = target === undefined ? [] : listRows(pages, target.id)
    const choices = [...rows.filter(({ id }) => chosenIds.includes(id)), ...rows.filter(({ id }) => !chosenIds.includes(id))]

    const save = (ids: readonly string[]) => onChange(ids.length === 0 ? null : { relation: ids })

    const toggle = (id: string) => {
        const isChosen = chosenIds.includes(id)
        if (config.isSingle !== true) {
            save(isChosen ? chosenIds.filter((other) => other !== id) : [...chosenIds, id])
            return
        }
        save(isChosen ? [] : [id])
        onDone?.()
    }

    return (
        <OptionPicker
            kind='rows'
            label={name}
            options={choices.map((page) => ({ id: page.id, name: getName(page) }))}
            chosenIds={chosenIds}
            initialQuery={initialQuery}
            onToggle={toggle}
            onCreate={target === undefined || !canCreate ? undefined : (title) => toggle(createRow(target, {}, title))}
        />
    )
}
