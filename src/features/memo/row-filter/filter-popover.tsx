'use client'

import { ListFilter } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import type { MemoRowFilter } from '@entities/memo/database/database.schema'
import type { RowContext } from '@entities/memo/database/row-filter'
import { createRowRule, pickCompleteRules } from '@entities/memo/database/row-rule-fields'
import { FilterEditor } from '@features/memo/row-filter/filter-editor'
import { BarButton } from '@shared/ui/bar-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type FilterPopoverProps = {
    label: string
    /** What the menu is called for those who do not see it. */
    menuLabel: string
    filter: MemoRowFilter
    context: RowContext
    /** The property for which a condition is to be added at once. `null` opens the menu as it is, and `undefined` keeps it closed. */
    opened: string | null | undefined
    onOpenedChange: (opened: string | null | undefined) => void
    onChange: (filter: MemoRowFilter) => void
}

const FilterForm: FC<Pick<FilterPopoverProps, 'filter' | 'context' | 'onChange'> & { propertyId: string | null }> = ({
    filter,
    context,
    propertyId,
    onChange,
}) => {
    const [draft, setDraft] = useState<MemoRowFilter>(() => {
        const property = context.properties.find(({ id }) => id === propertyId)
        return property === undefined ? filter : { ...filter, conditions: [...filter.conditions, createRowRule(property, context.calendar.today)] }
    })
    const t = useTranslations('memo')

    const handleChange = (next: MemoRowFilter) => {
        setDraft(next)
        onChange(pickCompleteRules(next, context))
    }

    return <FilterEditor label={t('database.choiceList')} filter={draft} properties={context.properties} onChange={handleChange} />
}

/** Conditions behind a button of a bar. `onChange` runs while the user writes, with the conditions that are complete. */
export const FilterPopover: FC<FilterPopoverProps> = ({ label, menuLabel, filter, context, opened, onOpenedChange, onChange }) => {
    const isOpen = opened !== undefined

    return (
        <Popover open={isOpen} onOpenChange={(next) => onOpenedChange(next ? null : undefined)}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton
                        label={label}
                        icon={<ListFilter />}
                        isCollapsible
                        hasSelection={filter.conditions.length > 0}
                        aria-expanded={isOpen}
                        onClick={() => onOpenedChange(isOpen ? undefined : null)}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={menuLabel}
                className='flex max-h-(--radix-popover-content-available-height) w-96 max-w-(--radix-popover-content-available-width) flex-col'>
                <ScrollFrame>
                    <FilterForm key={opened} filter={filter} context={context} propertyId={opened ?? null} onChange={onChange} />
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
