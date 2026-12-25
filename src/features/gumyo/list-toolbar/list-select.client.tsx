'use client'

import type { FC } from 'react'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { OptionSelect } from '@shared/ui/option-select'

export type ListSelectProps = ListAddress & {
    label: string
    /** Name of the condition in the address. */
    param: string
    options: readonly { value: string; label: string }[]
    /** Text of the first option, which takes the condition away. Leave it out when one of the options is always chosen. */
    allLabel?: string
}

const ALL_VALUE = '__all__'

export const ListSelect: FC<ListSelectProps> = ({ pathname, query, label, param, options, allLabel }) => {
    const { isPending, navigate } = useSearchNavigation()

    const value = query[param]?.toString()
    const allOptions = allLabel === undefined ? options : [{ value: ALL_VALUE, label: allLabel }, ...options]

    const handleValueChange = (nextValue: string) =>
        navigate(createListHref(pathname, query, { [param]: nextValue === ALL_VALUE ? undefined : nextValue }))

    return (
        <OptionSelect
            variant='bar'
            aria-label={label}
            aria-busy={isPending || undefined}
            options={allOptions}
            value={value ?? (allLabel === undefined ? '' : ALL_VALUE)}
            defaultOption={ALL_VALUE}
            onValueChange={handleValueChange}
        />
    )
}
