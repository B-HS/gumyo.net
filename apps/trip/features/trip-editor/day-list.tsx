'use client'

import { PlusIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import type { TripDay } from '@/entities/trip/trip.type'
import { EditorToolbar } from '@/features/trip-editor/editor-toolbar'
import { reorderItems } from '@/features/trip-editor/reorder'
import { SortableRow } from '@/features/trip-editor/sortable-row'
import { SortableRows } from '@/features/trip-editor/sortable-rows'
import { cn } from '@/shared/lib/utils'
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'
import { CellButton } from '@/shared/ui/cell-button'

const DAY_SHORT_LABEL_WIDTH_CLASS = 'min-w-20 max-w-32'

type DayListItem = Pick<TripDay, 'id' | 'shortLabel' | 'title'>

type DayListProps = {
    days: DayListItem[]
    selectedDayId: string | null
    onSelect: (dayId: string) => void
    onCreate: () => void
    onDelete: (dayId: string) => void
    onReorder: (dayIds: string[]) => void
    isPending: boolean
}

export const DayList: FC<DayListProps> = ({ days, selectedDayId, onSelect, onCreate, onDelete, onReorder, isPending }) => {
    const t = useTranslations('tripEditor.dayList')
    const [deletingDayId, setDeletingDayId] = useState<string | null>(null)

    const deletingDay = days.find((day) => day.id === deletingDayId)
    const handleReorder = (from: number, to: number) =>
        onReorder(
            reorderItems(
                days.map((day) => day.id),
                { from, to },
            ),
        )
    const handleDelete = () => {
        if (deletingDayId === null) return
        onDelete(deletingDayId)
        setDeletingDayId(null)
    }

    return (
        <div className='flex flex-col gap-px bg-seam'>
            <EditorToolbar
                title={t('title')}
                count={days.length}
                action={
                    <CellButton type='button' disabled={isPending} onClick={onCreate}>
                        <PlusIcon />
                        {t('add')}
                    </CellButton>
                }
            />
            {days.length === 0 ? (
                <p className='bg-card p-3 text-xs text-muted-foreground'>{t('empty')}</p>
            ) : (
                <SortableRows ids={days.map((day) => day.id)} onReorder={handleReorder}>
                    {days.map((day, index) => (
                        <SortableRow
                            key={day.id}
                            id={day.id}
                            index={index}
                            removeLabel={t('remove')}
                            isActive={day.id === selectedDayId}
                            onRemove={() => setDeletingDayId(day.id)}>
                            <button
                                className='flex w-full min-w-0 items-center gap-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
                                type='button'
                                onClick={() => onSelect(day.id)}>
                                <span
                                    className={cn(
                                        DAY_SHORT_LABEL_WIDTH_CLASS,
                                        'shrink-0 truncate font-mono text-xs leading-4 text-muted-foreground tabular-nums',
                                    )}>
                                    {day.shortLabel}
                                </span>
                                <span className='min-w-0 flex-1 truncate text-xs leading-4 text-foreground'>{day.title}</span>
                            </button>
                        </SortableRow>
                    ))}
                </SortableRows>
            )}
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
            <AlertDialog open={deletingDayId !== null} onOpenChange={(isOpen) => !isOpen && setDeletingDayId(null)}>
                <AlertDialogContent className='max-w-sm'>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deletingDay === undefined
                                ? t('deleteDefault')
                                : t('deleteDescription', { day: `${deletingDay.shortLabel} ${deletingDay.title}` })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                        <CellButton type='button' tone='destructive' disabled={isPending} onClick={handleDelete}>
                            {t('delete')}
                        </CellButton>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
