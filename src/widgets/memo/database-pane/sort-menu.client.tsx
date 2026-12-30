'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowUpDown, GripVertical, Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, MemoRowSort, MemoView } from '@entities/memo/database/database.schema'
import { getSorts } from '@entities/memo/database/view-rows'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useDragLabels } from '@features/memo/database/use-drag-labels'
import { useSortName } from '@features/memo/database-view/use-sort-name'
import { useViewChoice } from '@features/memo/database-view/use-view-choice'
import { reorderItems } from '@features/sortable-rows/reorder'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type SortMenuProps = { view: MemoView; properties: readonly MemoProperty[] }

type SortRowProps = {
    id: string
    name: string
    sort: MemoRowSort
    choices: readonly MemoProperty[]
    onChange: (sort: MemoRowSort) => void
    onRemove: () => void
}

const MAX_SORTS = 10

const getSortId = (sort: MemoRowSort) => ('field' in sort ? sort.field : sort.propertyId)

const SortRow: FC<SortRowProps> = ({ id, name, sort, choices, onChange, onRemove }) => {
    const t = useTranslations('memo')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={cn('flex items-center gap-1.5 border-b border-border bg-popover px-1 py-1.5', isDragging && 'relative z-10 opacity-80')}>
            <Button
                ref={setActivatorNodeRef}
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label={t('database.drag', { name })}
                className='cursor-grab touch-none text-muted-foreground'
                {...attributes}
                {...listeners}>
                <GripVertical aria-hidden='true' />
            </Button>
            {'field' in sort ? (
                <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{name}</span>
            ) : (
                <OptionSelect
                    aria-label={t('database.sortProperty')}
                    options={choices.map((property) => ({ value: property.id, label: property.name }))}
                    value={sort.propertyId}
                    onValueChange={(propertyId) => onChange({ ...sort, propertyId })}
                    className='min-w-0 flex-1'
                />
            )}
            <OptionSelect
                aria-label={t('database.sortDirection')}
                options={[
                    { value: 'asc', label: t('database.sortAsc') },
                    { value: 'desc', label: t('database.sortDesc') },
                ]}
                value={sort.direction}
                onValueChange={(direction) => onChange({ ...sort, direction })}
                className='w-28 shrink-0'
            />
            <Button type='button' variant='ghost' size='icon-sm' aria-label={t('database.sortRemove', { name })} onClick={onRemove}>
                <X aria-hidden='true' />
            </Button>
        </div>
    )
}

/** In which order a view shows its rows. The first line counts the most. */
export const SortMenu: FC<SortMenuProps> = ({ view, properties }) => {
    const [isOpen, setIsOpen] = useState(false)
    const t = useTranslations('memo')
    const dragLabels = useDragLabels()
    const getSortName = useSortName(properties)
    const { changeSorts } = useViewChoice()

    const sorts = getSorts(view)
    const unused = properties.filter(({ id, type }) => type !== 'relation' && !sorts.some((sort) => getSortId(sort) === id))
    const save = (next: readonly MemoRowSort[]) => changeSorts(view, next)

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton
                        label={t('database.sortLabel', { count: sorts.length })}
                        icon={<ArrowUpDown />}
                        isCollapsible
                        hasSelection={sorts.length > 0}
                        aria-expanded={isOpen}
                        onClick={() => setIsOpen(!isOpen)}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={t('database.sortLabel', { count: 0 })}
                className='flex max-h-(--radix-popover-content-available-height) w-80 max-w-(--radix-popover-content-available-width) flex-col'>
                <ScrollFrame contentClassName='flex flex-col'>
                    {sorts.length === 0 ? (
                        <p className='border-b border-border px-3 py-3 text-2xs leading-4 text-muted-foreground'>{t('database.sortNone')}</p>
                    ) : (
                        <SortableRows
                            ids={sorts.map(getSortId)}
                            labels={dragLabels}
                            onReorder={(from, to) => save(reorderItems([...sorts], { from, to }))}>
                            {sorts.map((sort, index) => (
                                <SortRow
                                    key={getSortId(sort)}
                                    id={getSortId(sort)}
                                    name={getSortName(sort)}
                                    sort={sort}
                                    choices={properties.filter((property) => property.id === getSortId(sort) || unused.includes(property))}
                                    onChange={(next) => save(sorts.with(index, next))}
                                    onRemove={() => save(sorts.toSpliced(index, 1))}
                                />
                            ))}
                        </SortableRows>
                    )}
                    {unused.length === 0 || sorts.length >= MAX_SORTS ? null : (
                        <div className='flex min-h-9 items-center px-1.5'>
                            <ActionMenu
                                align='start'
                                trigger={
                                    <Button type='button' variant='ghost' size='sm'>
                                        <Plus aria-hidden='true' />
                                        {t('database.sortAdd')}
                                    </Button>
                                }
                                items={unused.map((property) => ({
                                    key: property.id,
                                    label: property.name,
                                    icon: <PropertyIcon type={property.madeBy ?? property.type} />,
                                    onSelect: () => save([...sorts, { propertyId: property.id, direction: 'asc' }]),
                                }))}
                            />
                        </div>
                    )}
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )
}
