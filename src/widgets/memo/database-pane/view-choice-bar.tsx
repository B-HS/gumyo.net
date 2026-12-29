'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, MemoRowSort, MemoView } from '@entities/memo/database/database.schema'
import { getFilter, getSorts, hasOwnChoice } from '@entities/memo/database/view-rows'
import { useViewChoice } from '@features/memo/database-view/use-view-choice'
import { useSortName } from '@features/memo/database-view/use-sort-name'
import { useRuleLabel } from '@features/memo/row-filter/use-rule-label'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'
import { ConditionBar } from '@shared/ui/condition-bar'

type ViewChoiceBarProps = { view: MemoView; properties: readonly MemoProperty[]; isLocked: boolean }

/** What a view leaves out and how it sorts, with a way to make a choice of the user a part of the view. */
export const ViewChoiceBar: FC<ViewChoiceBarProps> = ({ view, properties, isLocked }) => {
    const t = useTranslations('memo')
    const { getRuleLabel } = useRuleLabel()
    const getSortName = useSortName(properties)
    const { changeFilter, changeSorts, clearChoice, dropChoice, shareChoice } = useViewChoice()

    const filter = getFilter(view)
    const sorts = getSorts(view)
    const isOwn = hasOwnChoice(view)

    const getSortLabel = (sort: MemoRowSort) =>
        t(sort.direction === 'asc' ? 'database.sortedAsc' : 'database.sortedDesc', { name: getSortName(sort) })

    const items = [
        ...filter.conditions.map((condition, index) => {
            const label = getRuleLabel(condition, properties)
            const remove = () => changeFilter(view, { ...filter, conditions: filter.conditions.toSpliced(index, 1) })
            return { id: `filter-${index}`, label, name: label, onRemove: remove }
        }),
        ...sorts.map((sort, index) => {
            const label = getSortLabel(sort)
            return { id: `sort-${index}`, label, name: label, onRemove: () => changeSorts(view, sorts.toSpliced(index, 1)) }
        }),
    ]

    const own = isOwn ? (
        <span className='flex items-center gap-2'>
            {t('database.choiceOwn')}
            {isLocked ? null : (
                <Button
                    type='button'
                    variant='outline'
                    size='xs'
                    onClick={() => shareChoice(view)}
                    className={cn('relative', COARSE_POINTER_TOUCH_TARGET)}>
                    {t('database.choiceShare')}
                </Button>
            )}
        </span>
    ) : undefined

    if (items.length === 0 && isOwn)
        return (
            <div className='flex min-h-9 shrink-0 items-center justify-end gap-2 border-b border-border bg-card px-3.5 py-2 text-2xs text-muted-foreground'>
                {own}
                <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    onClick={() => dropChoice(view)}
                    className={cn('relative', COARSE_POINTER_TOUCH_TARGET)}>
                    {t('database.choiceDrop')}
                </Button>
            </div>
        )
    return (
        <ConditionBar
            labels={{
                list: t('database.choiceList'),
                remove: t('database.choiceRemove', { name: '{name}' }),
                reset: t(isOwn ? 'database.choiceDrop' : 'database.choiceClear'),
            }}
            items={items}
            result={own}
            onReset={() => (isOwn ? dropChoice(view) : clearChoice(view))}
        />
    )
}
