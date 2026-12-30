'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Eye, EyeOff, GripVertical, Plus, SlidersHorizontal, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { arrangeProperties, listDeletedProperties, type PropertyInView } from '@entities/memo/database/database-parts'
import type { MemoProperty, MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { useDragLabels } from '@features/memo/database/use-drag-labels'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { reorderItems } from '@features/sortable-rows/reorder'
import { SortableRows } from '@features/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type PropertiesMenuProps = { source: MemoSource; view: MemoView; onDialogOpen: (dialog: MemoDialog) => void }

type PropertyRowProps = { column: PropertyInView; onEdit: () => void; onToggle: () => void }

const PropertyRow: FC<PropertyRowProps> = ({ column: { property, shown }, onEdit, onToggle }) => {
    const t = useTranslations('memo')
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: property.id })

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={cn('flex h-9 items-center gap-1 border-b border-border bg-popover px-1', isDragging && 'relative z-10 opacity-80')}>
            <Button
                ref={setActivatorNodeRef}
                type='button'
                variant='ghost'
                size='icon-xs'
                aria-label={t('database.drag', { name: property.name })}
                className='cursor-grab touch-none text-muted-foreground'
                {...attributes}
                {...listeners}>
                <GripVertical aria-hidden='true' />
            </Button>
            <button
                type='button'
                onClick={onEdit}
                className='flex h-full min-w-0 flex-1 items-center gap-2 text-start text-xs outline-none hover:underline focus-visible:underline'>
                <PropertyIcon type={property.madeBy ?? property.type} />
                <span className={cn('truncate leading-normal', !shown.isVisible && 'text-muted-foreground')}>{property.name}</span>
            </button>
            {property.type === 'title' ? null : (
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-pressed={shown.isVisible}
                    aria-label={t('database.columnShow', { name: property.name })}
                    onClick={onToggle}
                    className='text-muted-foreground'>
                    {shown.isVisible ? <Eye aria-hidden='true' /> : <EyeOff aria-hidden='true' />}
                </Button>
            )}
        </div>
    )
}

/** Which properties a view shows and in which order, with a way to add others and to bring deleted ones back. */
export const PropertiesMenu: FC<PropertiesMenuProps> = ({ source, view, onDialogOpen }) => {
    const [isOpen, setIsOpen] = useState(false)
    const t = useTranslations('memo')
    const dragLabels = useDragLabels()
    const { changeViewConfig, restoreProperty } = useStructureCommands()

    const columns = arrangeProperties(source, view)
    const deleted = listDeletedProperties(source)

    const save = (next: readonly PropertyInView[]) => changeViewConfig(view, { properties: next.map(({ shown }) => shown) })

    const openProperty = (property: MemoProperty | null) => {
        setIsOpen(false)
        onDialogOpen({ type: 'property', source, property, view })
    }

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <div className='flex'>
                    <BarButton label={t('database.properties')} icon={<SlidersHorizontal />} isCollapsible onClick={() => setIsOpen(!isOpen)} />
                </div>
            </PopoverTrigger>
            <PopoverContent
                align='end'
                aria-label={t('database.properties')}
                className='flex max-h-(--radix-popover-content-available-height) w-72 flex-col'>
                <ScrollFrame className='flex-1'>
                    <SortableRows
                        ids={columns.map(({ property }) => property.id)}
                        labels={dragLabels}
                        onReorder={(from, to) => save(reorderItems([...columns], { from, to }))}>
                        {columns.map((column) => (
                            <PropertyRow
                                key={column.property.id}
                                column={column}
                                onEdit={() => openProperty(column.property)}
                                onToggle={() =>
                                    save(
                                        columns.map((other) =>
                                            other === column ? { ...other, shown: { ...other.shown, isVisible: !other.shown.isVisible } } : other,
                                        ),
                                    )
                                }
                            />
                        ))}
                    </SortableRows>
                    {deleted.length > 0 ? (
                        <section aria-label={t('database.propertiesDeleted')}>
                            <h3 className='border-b border-border bg-muted/30 px-3 py-2 text-2xs leading-none font-medium text-muted-foreground'>
                                {t('database.propertiesDeleted')}
                            </h3>
                            {deleted.map((property) => (
                                <div key={property.id} className='flex h-9 items-center gap-2 border-b border-border ps-3 pe-1 text-muted-foreground'>
                                    <PropertyIcon type={property.madeBy ?? property.type} />
                                    <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{property.name}</span>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-sm'
                                        aria-label={t('database.propertyRestore', { name: property.name })}
                                        onClick={() => void restoreProperty(property.id)}>
                                        <Undo2 aria-hidden='true' />
                                    </Button>
                                </div>
                            ))}
                        </section>
                    ) : null}
                </ScrollFrame>
                <Button type='button' variant='ghost' size='bar-sm' onClick={() => openProperty(null)} className='h-9 shrink-0 justify-start px-3'>
                    <Plus aria-hidden='true' />
                    {t('database.propertyAdd')}
                </Button>
            </PopoverContent>
        </Popover>
    )
}
