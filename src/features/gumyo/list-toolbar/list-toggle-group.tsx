import type { FC } from 'react'
import type { ListSelectProps } from '@features/gumyo/list-toolbar/list-select.client'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { BarLinkGroup } from '@shared/ui/bar-link-group'

export type ListToggleGroupProps = ListSelectProps

const ALL_VALUE = ''

/** Every choice of a condition side by side, for a condition with few of them. */
export const ListToggleGroup: FC<ListToggleGroupProps> = ({ pathname, query, label, param, options, allLabel }) => {
    const allOptions = allLabel === undefined ? options : [{ value: ALL_VALUE, label: allLabel }, ...options]

    return (
        <BarLinkGroup
            label={label}
            value={query[param]?.toString() ?? ALL_VALUE}
            items={allOptions.map((option) => ({ ...option, href: createListHref(pathname, query, { [param]: option.value }) }))}
            className='shrink-0'
        />
    )
}
