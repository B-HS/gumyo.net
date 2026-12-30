'use client'

import { Check, ChevronsUpDown, Plus } from 'lucide-react'
import { type ChangeEvent, type FC, type KeyboardEvent, type ReactNode, type Ref, useId, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { OptionRow } from '@features/option-combobox/option-row'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { CountText } from '@shared/ui/count-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type OptionComboboxOption = { value: string; label: string; code?: string; keywords?: readonly string[]; count?: number; isMono?: boolean }

export type OptionComboboxProps = {
    'ref'?: Ref<HTMLButtonElement>
    'id'?: string
    'label': string
    'options': readonly OptionComboboxOption[]
    'placeholder': string
    'labels': { search: string; searchPlaceholder: string; list: string; empty: string; create?: string }
    'triggerText'?: string
    'variant'?: 'field' | 'bar'
    'footer'?: ReactNode
    'isQueryKept'?: boolean
    'isDisabled'?: boolean
    'className'?: string
    'aria-invalid'?: boolean
    'aria-describedby'?: string
    'onCreate'?: (label: string) => void
    'onQueryChange'?: (query: string) => void
} & (
    | { isMultiple?: false; value: string | null; onChange: (value: string) => void }
    | { isMultiple: true; value: readonly string[]; maxSelected?: number; onChange: (value: string[]) => void }
)

const OPEN_KEYS = ['ArrowDown', 'ArrowUp', 'Process']
const COMPOSED_LETTER = /[\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u
const CODE_CLASS = 'min-w-6 shrink-0 text-start font-mono text-2xs text-muted-foreground'
const TRIGGER_PROPS = {
    field: { variant: 'outline', className: 'w-full min-w-0 shrink justify-between border-input px-2.5 font-normal max-md:text-base' },
    bar: { variant: 'ghost', size: 'bar-sm', className: 'min-w-28 justify-between border-e border-border px-3.5' },
} as const

/**
 * Box that opens a searchable list. A letter typed on the closed box starts the search, except one that an input method still has to compose.
 * The search looks at `label`, `code` and `keywords`. `labels.create` shows the typed text at `{label}` and needs `onCreate`.
 * `onQueryChange` receives the search text when the list opens and whenever the text changes.
 * `bar` is a cell of a 36px bar with a line at its end. It shows how many options are chosen in a badge, so put the count in `label` too.
 */
export const OptionCombobox: FC<OptionComboboxProps> = ({
    ref,
    id,
    label,
    options,
    placeholder,
    labels,
    triggerText,
    variant = 'field',
    footer,
    isQueryKept = false,
    isDisabled = false,
    className,
    'aria-invalid': isInvalid,
    'aria-describedby': describedBy,
    onCreate,
    onQueryChange,
    ...selection
}) => {
    const searchRef = useRef<HTMLInputElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState(0)
    const listboxId = useId()

    const trimmedQuery = query.trim()
    const normalizedQuery = trimmedQuery.toLowerCase()
    const selectedOptions = options.filter(({ value }) => (selection.isMultiple ? selection.value.includes(value) : selection.value === value))
    const selectedOption = selection.isMultiple || triggerText ? undefined : selectedOptions.at(0)
    const isLimitReached = selection.isMultiple === true && selection.value.length >= (selection.maxSelected ?? Infinity)
    const canCreate =
        onCreate !== undefined && !isLimitReached && trimmedQuery !== '' && !options.some((option) => option.label.toLowerCase() === normalizedQuery)

    const rows = options
        .filter(({ label: optionLabel, code = '', keywords = [] }) =>
            [optionLabel, code, ...keywords].some((text) => text.toLowerCase().includes(normalizedQuery)),
        )
        .map((option) => {
            const isSelected = selectedOptions.includes(option)
            return { option, isSelected, isDisabled: isLimitReached && !isSelected }
        })
    const createIndex = rows.length
    const enabledIndexes = [...rows.flatMap((row, index) => (row.isDisabled ? [] : [index])), ...(canCreate ? [createIndex] : [])]
    const currentIndex = enabledIndexes.includes(activeIndex) ? activeIndex : enabledIndexes.at(0)
    const getRowId = (index: number) => `${listboxId}-${index}`
    const currentRowId = currentIndex === undefined ? undefined : getRowId(currentIndex)
    const valueText = triggerText ?? selectedOption?.label
    const badgeCount = variant === 'bar' && selection.isMultiple ? selection.value.length : 0

    const changeQuery = (nextQuery: string) => {
        setQuery(nextQuery)
        onQueryChange?.(nextQuery)
    }

    const openList = (firstQuery = '') => {
        changeQuery(firstQuery)
        setActiveIndex(firstQuery === '' && !selection.isMultiple ? options.findIndex(({ value }) => value === selection.value) : 0)
        setIsOpen(true)
    }

    const changeValue = ({ option: { value }, isSelected }: (typeof rows)[number]) => {
        if (!selection.isMultiple) {
            selection.onChange(value)
            return
        }

        selection.onChange(isSelected ? selection.value.filter((selectedValue) => selectedValue !== value) : [...selection.value, value])
    }

    const chooseRow = (index: number) => {
        if (!enabledIndexes.includes(index)) return

        if (index === createIndex) onCreate?.(trimmedQuery)
        else changeValue(rows[index])

        if (!selection.isMultiple) {
            setIsOpen(false)
            return
        }

        if (isQueryKept || query === '') return
        changeQuery('')
        setActiveIndex(0)
    }

    const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return

        const isLetter = [...event.key].length === 1 && event.key !== ' '
        if (!isLetter && !OPEN_KEYS.includes(event.key)) return

        event.preventDefault()
        openList(isLetter && !COMPOSED_LETTER.test(event.key) ? event.key : '')
    }

    const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
        changeQuery(event.target.value)
        setActiveIndex(0)
    }

    const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.nativeEvent.isComposing || currentIndex === undefined) return

        if (isConfirmEnter(event)) {
            event.preventDefault()
            chooseRow(currentIndex)
            return
        }

        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        const nextIndex = enabledIndexes.at((enabledIndexes.indexOf(currentIndex) + step) % enabledIndexes.length) ?? currentIndex
        setActiveIndex(nextIndex)
        document.getElementById(getRowId(nextIndex))?.scrollIntoView({ block: 'nearest' })
    }

    const handleOpenAutoFocus = (event: Event) => {
        event.preventDefault()
        searchRef.current?.focus({ preventScroll: true })
        searchRef.current?.setSelectionRange(query.length, query.length)
        if (currentRowId) document.getElementById(currentRowId)?.scrollIntoView({ block: 'nearest' })
    }

    return (
        <Popover open={isOpen} onOpenChange={(nextIsOpen) => (nextIsOpen ? openList() : setIsOpen(false))}>
            <PopoverTrigger asChild>
                <Button
                    ref={ref}
                    id={id}
                    data-slot='option-combobox'
                    type='button'
                    {...TRIGGER_PROPS[variant]}
                    role='combobox'
                    aria-haspopup='listbox'
                    aria-expanded={isOpen}
                    aria-controls={listboxId}
                    aria-label={label}
                    aria-invalid={isInvalid}
                    aria-describedby={describedBy}
                    disabled={isDisabled}
                    onKeyDown={handleTriggerKeyDown}
                    className={cn(TRIGGER_PROPS[variant].className, className)}>
                    <span className={cn('flex min-w-0 items-center', variant === 'bar' ? 'gap-1.5' : 'gap-2')}>
                        {selectedOption?.code ? <span className={CODE_CLASS}>{selectedOption.code}</span> : null}
                        <span className={cn('truncate leading-normal', !valueText && 'text-muted-foreground', selectedOption?.isMono && 'font-mono')}>
                            {valueText ?? placeholder}
                        </span>
                        {badgeCount > 0 ? <Badge variant='default'>{badgeCount}</Badge> : null}
                    </span>
                    <ChevronsUpDown aria-hidden='true' className='text-muted-foreground' />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align='start'
                aria-label={label}
                onOpenAutoFocus={handleOpenAutoFocus}
                className='flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-56 flex-col'>
                <Input
                    ref={searchRef}
                    role='combobox'
                    aria-label={labels.search}
                    aria-expanded={isOpen}
                    aria-controls={listboxId}
                    aria-autocomplete='list'
                    aria-activedescendant={currentRowId}
                    autoComplete='off'
                    value={query}
                    placeholder={labels.searchPlaceholder}
                    onChange={handleQueryChange}
                    onKeyDown={handleSearchKeyDown}
                    className='shrink-0 rounded-none border-0 border-b border-border'
                />
                <ScrollFrame
                    id={listboxId}
                    role='listbox'
                    aria-label={labels.list}
                    aria-multiselectable={selection.isMultiple}
                    className='max-h-56'
                    contentClassName='p-1 empty:p-0'>
                    {rows.map(({ option, isSelected, isDisabled: isRowDisabled }, index) => (
                        <OptionRow
                            key={option.value}
                            id={getRowId(index)}
                            isActive={index === currentIndex}
                            isSelected={isSelected}
                            isDisabled={isRowDisabled}
                            onActivate={() => setActiveIndex(index)}
                            onChoose={() => chooseRow(index)}>
                            {option.code ? <span className={CODE_CLASS}>{option.code}</span> : null}
                            <span className={cn('min-w-0 flex-1 truncate leading-normal', option.isMono && 'font-mono')}>{option.label}</span>
                            {option.count === undefined ? null : <CountText value={option.count} />}
                            {isSelected || option.count !== undefined ? (
                                <Check aria-hidden='true' className={cn('text-signal', !isSelected && 'invisible')} />
                            ) : null}
                        </OptionRow>
                    ))}
                    {canCreate ? (
                        <OptionRow
                            id={getRowId(createIndex)}
                            isActive={createIndex === currentIndex}
                            onActivate={() => setActiveIndex(createIndex)}
                            onChoose={() => chooseRow(createIndex)}>
                            <Plus aria-hidden='true' className='text-muted-foreground' />
                            <span className='min-w-0 flex-1 truncate leading-normal'>
                                {formatLabel(labels.create ?? '{label}', { label: trimmedQuery })}
                            </span>
                        </OptionRow>
                    ) : null}
                </ScrollFrame>
                <div role='status'>
                    {rows.length === 0 && !canCreate ? <p className='px-3 py-4 text-center text-2xs text-muted-foreground'>{labels.empty}</p> : null}
                </div>
                {footer ? <div className='flex h-9 shrink-0 items-stretch justify-between border-t border-border'>{footer}</div> : null}
            </PopoverContent>
        </Popover>
    )
}
