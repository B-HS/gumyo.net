'use client'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { TripDay } from '@entities/trip/trip/trip.type'
import { reorderItems } from '@features/sortable-rows/reorder'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { Section } from '@shared/ui/section'

type DayListItem = Pick<TripDay, 'id' | 'shortLabel' | 'title'>

export type DayListProps = {
    days: readonly DayListItem[]
    selectedDayId: string | null
    onSelect: (dayId: string) => void
    onCreate: () => void
    /** Rejects when the day was not deleted, which keeps the question open. */
    onDelete: (dayId: string) => Promise<void>
    onReorder: (dayIds: string[]) => void
}

export const DayList: FC<DayListProps> = ({ days, selectedDayId, onSelect, onCreate, onDelete, onReorder }) => {
    const listRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<Element>(null)

    const t = useTranslations('tripEditor.dayList')
    const tUi = useTranslations('ui')
    const [deletingDay, setDeletingDay] = useState<DayListItem | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const dayIds = days.map(({ id }) => id)

    const askDelete = (day: DayListItem) => {
        triggerRef.current = document.activeElement
        setDeletingDay(day)
        setIsConfirmOpen(true)
    }

    const handleDelete = async () => {
        if (deletingDay) await onDelete(deletingDay.id)
    }

    const handleCloseAutoFocus = (event: Event) => {
        event.preventDefault()
        const trigger = triggerRef.current
        const target = trigger instanceof HTMLElement && listRef.current?.contains(trigger) ? trigger : listRef.current
        target?.focus({ preventScroll: true })
    }

    return (
        <div
            ref={listRef}
            role='group'
            aria-label={t('title')}
            tabIndex={-1}
            data-slot='day-list'
            className='flex min-w-0 flex-col border-b border-border focus-visible:-outline-offset-1 lg:border-e lg:border-b-0'>
            <Section
                title={t('title')}
                count={days.length}
                end={<BarButton label={t('add')} icon={<Plus />} onClick={onCreate} />}
                className='flex-1'>
                {days.length === 0 ? (
                    <EmptyState size='inline' title={t('empty')} className='lg:border-b lg:border-border' />
                ) : (
                    <SortableRows
                        ids={dayIds}
                        className='lg:border-b lg:border-border'
                        onReorder={(from, to) => onReorder(reorderItems(dayIds, { from, to }))}>
                        {days.map((day, index) => (
                            <SortableRow
                                key={day.id}
                                id={day.id}
                                index={index}
                                removeLabel={t('remove')}
                                isActive={day.id === selectedDayId}
                                onRemove={() => askDelete(day)}>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='bar'
                                    aria-current={day.id === selectedDayId ? 'true' : undefined}
                                    className='-my-1 flex h-6 w-full min-w-0 justify-start gap-2 px-0 text-left'
                                    onClick={() => onSelect(day.id)}>
                                    <span className='max-w-32 min-w-20 shrink-0 truncate font-mono text-xs leading-4 font-normal text-muted-foreground tabular-nums'>
                                        {day.shortLabel}
                                    </span>
                                    <span className='min-w-0 flex-1 truncate text-xs leading-4 font-normal text-foreground'>{day.title}</span>
                                </Button>
                            </SortableRow>
                        ))}
                    </SortableRows>
                )}
            </Section>
            <ConfirmDialog
                open={isConfirmOpen}
                title={t('deleteTitle')}
                description={deletingDay ? t('deleteDescription', { day: `${deletingDay.shortLabel} ${deletingDay.title}` }) : t('deleteDefault')}
                cancelLabel={tUi('cancel')}
                confirmLabel={t('delete')}
                onOpenChange={setIsConfirmOpen}
                onConfirm={handleDelete}
                onCloseAutoFocus={handleCloseAutoFocus}
            />
        </div>
    )
}
