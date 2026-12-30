'use client'

import { Plus } from 'lucide-react'
import { type FC, type KeyboardEvent, type ReactNode, type Ref, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { OptionRow } from '@features/option-combobox/option-row'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type OptionListRow = { key: string; content: ReactNode; isSelected?: boolean; isDisabled?: boolean }

export type OptionListProps = {
    /** The id of the list, which is also the start of the ids of its rows. */
    id: string
    searchRef?: Ref<HTMLInputElement>
    labels: { search: string; searchPlaceholder: string; list: string; empty: string }
    query: string
    /** What the search has found. */
    rows: readonly OptionListRow[]
    /** Offers to make what is typed, as one more row at the end. */
    createLabel?: string
    /** The row that the keyboard is on first. */
    initialIndex?: number
    isMultiple?: boolean
    onQueryChange: (query: string) => void
    /** The index of the row to make something new is the number of `rows`. */
    onChoose: (index: number) => void
}

/**
 * A search box over the list of what it has found, for a popover. The focus stays in the box, and the arrow keys move over the rows.
 * A new search begins at the first row again.
 */
export const OptionList: FC<OptionListProps> = ({
    id,
    searchRef,
    labels,
    query,
    rows,
    createLabel,
    initialIndex = 0,
    isMultiple,
    onQueryChange,
    onChoose,
}) => {
    const [active, setActive] = useState({ query, index: initialIndex })

    const activeIndex = active.query === query ? active.index : 0
    const createIndex = rows.length
    const enabledIndexes = [
        ...rows.flatMap(({ isDisabled }, index) => (isDisabled ? [] : [index])),
        ...(createLabel === undefined ? [] : [createIndex]),
    ]
    const currentIndex = enabledIndexes.includes(activeIndex) ? activeIndex : enabledIndexes.at(0)
    const getRowId = (index: number) => `${id}-${index}`

    const activate = (index: number) => setActive({ query, index })

    const choose = (index: number) => {
        if (enabledIndexes.includes(index)) onChoose(index)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing || currentIndex === undefined) return

        if (isConfirmEnter(event)) {
            event.preventDefault()
            event.stopPropagation()
            choose(currentIndex)
            return
        }

        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        const nextIndex = enabledIndexes.at((enabledIndexes.indexOf(currentIndex) + step) % enabledIndexes.length) ?? currentIndex
        activate(nextIndex)
        document.getElementById(getRowId(nextIndex))?.scrollIntoView({ block: 'nearest' })
    }

    return (
        <>
            <Input
                ref={searchRef}
                role='combobox'
                aria-label={labels.search}
                aria-expanded
                aria-controls={id}
                aria-autocomplete='list'
                aria-activedescendant={currentIndex === undefined ? undefined : getRowId(currentIndex)}
                autoComplete='off'
                value={query}
                placeholder={labels.searchPlaceholder}
                onChange={({ target }) => {
                    setActive({ query: target.value, index: 0 })
                    onQueryChange(target.value)
                }}
                onKeyDown={handleKeyDown}
                className='shrink-0 rounded-none border-0 border-b border-border'
            />
            <ScrollFrame
                id={id}
                role='listbox'
                aria-label={labels.list}
                aria-multiselectable={isMultiple}
                className='max-h-56'
                contentClassName='p-1 empty:p-0'>
                {rows.map(({ key, content, isSelected, isDisabled }, index) => (
                    <OptionRow
                        key={key}
                        id={getRowId(index)}
                        isActive={index === currentIndex}
                        isSelected={isSelected}
                        isDisabled={isDisabled}
                        onActivate={() => activate(index)}
                        onChoose={() => choose(index)}>
                        {content}
                    </OptionRow>
                ))}
                {createLabel === undefined ? null : (
                    <OptionRow
                        id={getRowId(createIndex)}
                        isActive={createIndex === currentIndex}
                        onActivate={() => activate(createIndex)}
                        onChoose={() => choose(createIndex)}>
                        <Plus aria-hidden='true' className='text-muted-foreground' />
                        <span className='min-w-0 flex-1 truncate leading-normal'>{createLabel}</span>
                    </OptionRow>
                )}
            </ScrollFrame>
            <div role='status'>
                {rows.length === 0 && createLabel === undefined ? (
                    <p className='px-3 py-4 text-center text-2xs text-muted-foreground'>{labels.empty}</p>
                ) : null}
            </div>
        </>
    )
}
