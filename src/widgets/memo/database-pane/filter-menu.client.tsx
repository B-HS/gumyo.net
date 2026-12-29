'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoView } from '@entities/memo/database/database.schema'
import type { RowContext } from '@entities/memo/database/row-filter'
import { getFilter } from '@entities/memo/database/view-rows'
import { useViewChoice } from '@features/memo/database-view/use-view-choice'
import { FilterPopover } from '@features/memo/row-filter/filter-popover'

type FilterMenuProps = {
    view: MemoView
    context: RowContext
    /** The property for which a condition is to be added at once. `null` opens the menu as it is, and `undefined` keeps it closed. */
    opened: string | null | undefined
    onOpenedChange: (opened: string | null | undefined) => void
}

/** Says which rows a view shows. */
export const FilterMenu: FC<FilterMenuProps> = ({ view, context, opened, onOpenedChange }) => {
    const t = useTranslations('memo')
    const { changeFilter } = useViewChoice()
    const filter = getFilter(view)

    return (
        <FilterPopover
            label={t('database.filterLabel', { count: filter.conditions.length })}
            menuLabel={t('database.filterLabel', { count: 0 })}
            filter={filter}
            context={context}
            opened={opened}
            onOpenedChange={onOpenedChange}
            onChange={(next) => changeFilter(view, next)}
        />
    )
}
