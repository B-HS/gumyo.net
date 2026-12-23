'use client'

import type { FC, MouseEvent } from 'react'
import { useTranslations } from 'next-intl'
import { useDeleteTrip } from '@/entities/trip/trip.query'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'

export type TripDeleteTarget = { id: string; title: string }

type TripDeleteDialogProps = {
    target: TripDeleteTarget | null
    onOpenChange: (open: boolean) => void
}

export const TripDeleteDialog: FC<TripDeleteDialogProps> = ({ target, onOpenChange }) => {
    const t = useTranslations('trips.deleteDialog')
    const deleteTrip = useDeleteTrip()

    const handleConfirm = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault()
        if (target === null) return
        deleteTrip.mutate(target.id, { onSuccess: () => onOpenChange(false) })
    }

    return (
        <AlertDialog open={target !== null} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{t('title')}</AlertDialogTitle>
                    <AlertDialogDescription>{t('description', { title: target?.title ?? '' })}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={deleteTrip.isPending}>{t('cancel')}</AlertDialogCancel>
                    <AlertDialogAction disabled={deleteTrip.isPending} onClick={handleConfirm}>
                        {deleteTrip.isPending ? t('deleting') : t('delete')}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
