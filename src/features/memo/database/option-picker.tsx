'use client'

import { Check, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useId, useRef, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import type { MemoOption } from '@entities/memo/database/database.schema'
import { OptionChip } from '@features/memo/database/option-chip'
import { OptionRow } from '@features/option-combobox/option-row'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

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
    const listRef = useRef<HTMLDivElement>(null)
    const [query, setQuery] = useState(initialQuery)
    const [activeIndex, setActiveIndex] = useState(0)
    const listId = useId()

    const t = useTranslations('memo')

    const name = query.trim()
    const words = name.toLowerCase()
    const texts = TEXTS[kind]
    const found = options.filter((option) => option.name.toLowerCase().includes(words)).slice(0, MAX_SHOWN)
    const canCreate = onCreate !== undefined && name !== '' && !options.some((option) => option.name.toLowerCase() === words)
    const count = found.length + (canCreate ? 1 : 0)
    const currentIndex = Math.min(activeIndex, count - 1)
    const getRowId = (index: number) => `${listId}-${index}`

    const choose = (index: number) => {
        const option = found[index]
        if (option !== undefined) onToggle(option.id)
        else if (canCreate) onCreate?.(name)
        setQuery('')
        setActiveIndex(0)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing || count === 0) return
        if (isConfirmEnter(event)) {
            event.preventDefault()
            event.stopPropagation()
            choose(currentIndex)
            return
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
        event.preventDefault()
        const next = (currentIndex + (event.key === 'ArrowDown' ? 1 : count - 1)) % count
        setActiveIndex(next)
        listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
    }

    return (
        <>
            <Input
                role='combobox'
                aria-label={t(`database.${texts.search}`)}
                aria-expanded
                aria-controls={listId}
                aria-autocomplete='list'
                aria-activedescendant={count > 0 ? getRowId(currentIndex) : undefined}
                autoComplete='off'
                value={query}
                placeholder={t(`database.${onCreate === undefined ? texts.search : texts.searchOrCreate}`)}
                onChange={(event) => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                }}
                onKeyDown={handleKeyDown}
                className='shrink-0 rounded-none border-0 border-b border-border'
            />
            <ScrollFrame viewportRef={listRef} id={listId} role='listbox' aria-label={label} className='max-h-56' contentClassName='p-1 empty:p-0'>
                {found.map((option, index) => (
                    <OptionRow
                        key={option.id}
                        id={getRowId(index)}
                        isActive={index === currentIndex}
                        isSelected={chosenIds.includes(option.id)}
                        onActivate={() => setActiveIndex(index)}
                        onChoose={() => choose(index)}>
                        {kind !== 'options' ? (
                            <span className='min-w-0 flex-1 truncate leading-normal'>{option.name}</span>
                        ) : (
                            <span className='flex min-w-0 flex-1'>
                                <OptionChip option={{ color: null, ...option }} className='shrink' />
                            </span>
                        )}
                        {chosenIds.includes(option.id) ? <Check aria-hidden='true' className='text-signal' /> : null}
                    </OptionRow>
                ))}
                {canCreate ? (
                    <OptionRow
                        id={getRowId(found.length)}
                        isActive={currentIndex === found.length}
                        onActivate={() => setActiveIndex(found.length)}
                        onChoose={() => choose(found.length)}>
                        <Plus aria-hidden='true' className='text-muted-foreground' />
                        <span className='min-w-0 flex-1 truncate leading-normal'>{t(`database.${texts.create}`, { name })}</span>
                    </OptionRow>
                ) : null}
            </ScrollFrame>
            <div role='status'>
                {count === 0 ? <p className='px-3 py-4 text-center text-2xs text-muted-foreground'>{t(`database.${texts.none}`)}</p> : null}
            </div>
        </>
    )
}
