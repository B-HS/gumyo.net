'use client'

import { type FC, useState } from 'react'
import { OptionCombobox, type OptionComboboxOption } from '@features/option-combobox/option-combobox'

export type SearchPickerOption = Pick<OptionComboboxOption, 'value' | 'label'>

export type SearchPickerProps = {
    label: string
    /** What the server found for the text of the last `onSearch`. */
    options: readonly SearchPickerOption[]
    /** The chosen item, which is shown even when it is not in `options`. */
    selected: SearchPickerOption | null
    labels: { placeholder: string; search: string; searchPlaceholder: string; list: string; empty: string }
    isSearching: boolean
    hasFailed: boolean
    /** Receives the trimmed text when the list opens and whenever the text changes. */
    onSearch: (query: string) => void
    onSelect: (value: string) => void
}

const SEARCHING_TEXT = '찾는 중'
const FAILED_TEXT = '찾지 못했습니다. 닫았다가 다시 여세요.'
const NO_OPTIONS: readonly SearchPickerOption[] = []

/** Cell of a filter bar that picks one item out of a list that only the server can search. */
export const SearchPicker: FC<SearchPickerProps> = ({ label, options, selected, labels, isSearching, hasFailed, onSearch, onSelect }) => {
    const [query, setQuery] = useState('')

    const foundOptions = isSearching || hasFailed ? NO_OPTIONS : options

    const getEmptyText = () => {
        if (isSearching) return SEARCHING_TEXT
        return hasFailed ? FAILED_TEXT : labels.empty
    }

    const handleQueryChange = (nextQuery: string) => {
        setQuery(nextQuery.trim())
        onSearch(nextQuery.trim())
    }

    const handleChange = (value: string) => {
        if (value !== selected?.value) onSelect(value)
    }

    return (
        <OptionCombobox
            variant='bar'
            label={label}
            options={foundOptions.map(({ value, label: optionLabel }) => ({ value, label: optionLabel, keywords: [query] }))}
            value={selected?.value ?? null}
            triggerText={selected?.label}
            placeholder={labels.placeholder}
            labels={{ ...labels, empty: getEmptyText() }}
            onChange={handleChange}
            onQueryChange={handleQueryChange}
            className='max-w-56'
        />
    )
}
