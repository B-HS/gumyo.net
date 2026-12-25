'use client'

import type { FC } from 'react'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { toDateOnly } from '@shared/lib/date-only'
import { DateInput, type DateInputProps } from '@shared/ui/date-input'

export type ListDateRangeProps = ListAddress & {
    label: string
    /** Names of the two days in the address. */
    params?: { from: string; to: string }
}

const DEFAULT_PARAMS = { from: 'from', to: 'to' } as const
const CELL_CLASS_NAME = [
    'h-full shrink-0 items-stretch gap-0! border-e border-border *:data-[slot=button]:h-full *:data-[slot=button]:w-8 *:data-[slot=button]:rounded-none',
    '*:data-[slot=date-picker]:h-full *:data-[slot=date-picker]:min-w-28 *:data-[slot=date-picker]:rounded-none *:data-[slot=date-picker]:border-0',
    '*:focus-visible:ring-1 *:focus-visible:ring-ring *:focus-visible:ring-inset',
]

export const ListDateRange: FC<ListDateRangeProps> = ({ pathname, query, label, params = DEFAULT_PARAMS }) => {
    const { navigate } = useSearchNavigation()

    const from = query[params.from]?.toString() ?? null
    const to = query[params.to]?.toString() ?? null

    const change = (param: string, value: string | undefined) => navigate(createListHref(pathname, query, { [param]: value }))

    const createDayProps = (param: string, name: string, value: string | null) =>
        ({
            value,
            ariaLabel: `${label} ${name}`,
            placeholder: name,
            clearLabel: `${label} ${name} 지우기`,
            size: 'bar-sm',
            onChange: (day) => change(param, day),
            onClear: value === null ? undefined : () => change(param, undefined),
            className: CELL_CLASS_NAME.join(' '),
        }) as const satisfies DateInputProps

    return (
        <div role='group' aria-label={label} className='flex shrink-0 items-stretch'>
            <DateInput {...createDayProps(params.from, '시작일', from)} isDateDisabled={(date) => to !== null && toDateOnly(date) > to} />
            <DateInput {...createDayProps(params.to, '종료일', to)} isDateDisabled={(date) => from !== null && toDateOnly(date) < from} />
        </div>
    )
}
