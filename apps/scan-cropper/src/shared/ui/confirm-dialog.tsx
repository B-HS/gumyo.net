'use client'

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
import type { FC } from 'react'

type ConfirmDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    description: string
    cancelLabel: string
    confirmLabel: string
    onConfirm: () => void
}

export const ConfirmDialog: FC<ConfirmDialogProps> = ({ open, onOpenChange, title, description, cancelLabel, confirmLabel, onConfirm }) => (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent className='max-w-sm'>
            <AlertDialogHeader>
                <AlertDialogTitle>{title}</AlertDialogTitle>
                <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
                <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
)
