'use client'

import { ListFilter } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import type { MemoRowFilter, MemoView } from '@entities/memo/database/database.schema'
import type { RowContext } from '@entities/memo/database/row-filter'
import { createRowRule, pickCompleteRules } from '@entities/memo/database/row-rule-fields'
import { getFilter } from '@entities/memo/database/view-rows'
import { useViewChoice } from '@features/memo/database-view/use-view-choice'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { BarButton } from '@shared/ui/bar-button'

type FilterMenuProps = {
    view: MemoView
    context: RowContext
    /** The property for which a condition is to be added at once. `null` opens the menu as it is, and `undefined` keeps it closed. */
    opened: string | null | undefined
    onOpenedChange: (opened: string | null | undefined) => void
}

const FilterForm: FC<Pick<FilterMenuProps, 'view' | 'context'> & { propertyId: string | null }> = ({ view, context, propertyId }) => {
    const [draft, setDraft] = useState<MemoRowFilter>(() => {
        const filter = getFilter(view)
        const property = context.properties.find(({ id }) => id === propertyId)
        return property === undefined ? filter : { ...filter, conditions: [...filter.conditions, createRowRule(property, context.calendar.today)] }
    })
    const t = useTranslations('memo')
    const { changeFilter } = useViewChoice()

    const handleChange = (next: MemoRowFilter) => {
        setDraft(next)
        changeFilter(view, pickCompleteRules(next, context))
    }

    return <FilterEditor label={t('database.choiceList')} filter={draft} properties={context.properties} onChange={handleChange} />
}

/** Says which rows a view shows. The rows follow while the user writes, as soon as a condition is complete. */
export const FilterMenu: FC<FilterMenuProps> = ({ view, context, opened, onOpenedChange }) => {
    const t = useTranslations('memo')
    const count = getFilter(view).conditions.length
    const isOpen = opened !== undefined

    return (
        <Popover open={isOpen} onOpenChange={(next) => onOpenedChange(next ? null : undefined)}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton
                        label={t('database.filterLabel', { count })}
                        icon={<ListFilter />}
                        isCollapsible
                        hasSelection={count > 0}
                        aria-expanded={isOpen}
                        onClick={() => onOpenedChange(isOpen ? undefined : null)}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={t('database.filterLabel', { count: 0 })}
                className='max-h-(--radix-popover-content-available-height) w-96 max-w-(--radix-popover-content-available-width) overflow-y-auto'>
                <FilterForm key={opened} view={view} context={context} propertyId={opened ?? null} />
            </PopoverContent>
        </Popover>
    )
}
