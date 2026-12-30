'use client'

import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import type { MemoOption } from '@entities/memo/database/database.schema'
import { OptionChip } from '@features/memo/database/option-chip'
import { OptionList } from '@features/option-combobox/option-list'

type PickedItem = Pick<MemoOption, 'id' | 'name'> & Partial<MemoOption>

const TEXTS = {
    options: { search: 'optionSearch', searchOrCreate: 'optionSearchOrCreate', create: 'optionCreate', none: 'optionNone' },
    rows: { search: 'rowSearch', searchOrCreate: 'rowSearchOrCreate', create: 'rowCreate', none: 'rowNone' },
    people: { search: 'personSearch', searchOrCreate: 'personSearch', create: 'personSearch', none: 'personNone' },
} as const

type OptionPickerProps = {
    label: string
    options: readonly PickedItem[]
    /** Rows and people have no colors. */
    kind?: keyof typeof TEXTS
    chosenIds: readonly string[]
    /** What is typed first, when a letter has opened it. */
    initialQuery: string
    onToggle: (optionId: string) => void
    /** Missing where nothing new can be made. */
    onCreate?: (name: string) => void
}

const MAX_SHOWN = 50

/** The list of options in a popover, with a box that searches them. */
export const OptionPicker: FC<OptionPickerProps> = ({ label, options, kind = 'options', chosenIds, initialQuery, onToggle, onCreate }) => {
    const [query, setQuery] = useState(initialQuery)
    const listId = useId()

    const t = useTranslations('memo')

    const name = query.trim()
    const words = name.toLowerCase()
    const texts = TEXTS[kind]
    const found = options.filter((option) => option.name.toLowerCase().includes(words)).slice(0, MAX_SHOWN)
    const canCreate = onCreate !== undefined && name !== '' && !options.some((option) => option.name.toLowerCase() === words)

    const choose = (index: number) => {
        const option = found[index]
        if (option !== undefined) onToggle(option.id)
        else if (canCreate) onCreate?.(name)
        setQuery('')
    }

    return (
        <OptionList
            id={listId}
            labels={{
                search: t(`database.${texts.search}`),
                searchPlaceholder: t(`database.${onCreate === undefined ? texts.search : texts.searchOrCreate}`),
                list: label,
                empty: t(`database.${texts.none}`),
            }}
            query={query}
            rows={found.map((option) => {
                const isSelected = chosenIds.includes(option.id)
                return {
                    key: option.id,
                    isSelected,
                    content: (
                        <>
                            {kind !== 'options' ? (
                                <span className='min-w-0 flex-1 truncate leading-normal'>{option.name}</span>
                            ) : (
                                <span className='flex min-w-0 flex-1'>
                                    <OptionChip option={{ color: null, ...option }} className='shrink' />
                                </span>
                            )}
                            {isSelected ? <Check aria-hidden='true' className='text-signal' /> : null}
                        </>
                    ),
                }
            })}
            createLabel={canCreate ? t(`database.${texts.create}`, { name }) : undefined}
            onQueryChange={setQuery}
            onChoose={choose}
        />
    )
}
