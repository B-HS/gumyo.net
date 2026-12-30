'use client'

import { type FC, type ReactElement, type ReactNode, useState, useTransition } from 'react'
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@sharpening/core/components/alert-dialog'
import { BusyButton } from '@shared/ui/busy-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type ConfirmDialogProps = {
    title: string
    description: ReactNode
    children?: ReactNode
    cancelLabel: string
    confirmLabel: string
    pendingLabel?: string
    confirmSlot?: string
    isDestructive?: boolean
    /** Blocks the confirm button until what the dialog has to say is there. */
    isConfirmDisabled?: boolean
    onConfirm: () => void | boolean | Promise<void | boolean>
    onCloseAutoFocus?: (event: Event) => void
} & ({ trigger: ReactElement } | { open: boolean; onOpenChange: (open: boolean) => void })

/**
 * Asks before an action. It closes at once when `onConfirm` is synchronous, and stays locked until a returned promise settles.
 * Returning `false` or rejecting keeps it open. `children` is drawn between the description and the buttons. `confirmSlot` is the `data-slot` of the confirm button, for tests that look it up. A navigation started by `onConfirm` keeps it locked until the next screen is shown.
 */
export const ConfirmDialog: FC<ConfirmDialogProps> = ({
    title,
    description,
    children,
    cancelLabel,
    confirmLabel,
    pendingLabel,
    confirmSlot = 'confirm-dialog-action',
    isDestructive = true,
    isConfirmDisabled = false,
    onConfirm,
    onCloseAutoFocus,
    ...control
}) => {
    const [isTriggerOpen, setIsTriggerOpen] = useState(false)
    const [isPending, startTransition] = useTransition()

    const hasTrigger = 'trigger' in control
    const isOpen = hasTrigger ? isTriggerOpen : control.open
    const setIsOpen = hasTrigger ? setIsTriggerOpen : control.onOpenChange

    const closeWhenDone = async (result: Promise<void | boolean>) => {
        try {
            if ((await result) === false) return
        } catch (error) {
            console.error(error)
            return
        }

        startTransition(() => setIsOpen(false))
    }

    const handleConfirm = () => {
        const result = onConfirm()

        if (result instanceof Promise) {
            startTransition(() => closeWhenDone(result))
            return
        }

        if (result !== false) setIsOpen(false)
    }

    return (
        <AlertDialog open={isOpen} onOpenChange={(nextIsOpen) => !isPending && setIsOpen(nextIsOpen)}>
            {hasTrigger ? <AlertDialogTrigger asChild>{control.trigger}</AlertDialogTrigger> : null}
            <AlertDialogContent data-slot='confirm-dialog' onCloseAutoFocus={onCloseAutoFocus}>
                <AlertDialogHeader className={children ? undefined : 'border-b-0'}>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                {children ? <ScrollFrame contentClassName='p-4'>{children}</ScrollFrame> : null}
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>{cancelLabel}</AlertDialogCancel>
                    <BusyButton
                        data-slot={confirmSlot}
                        type='button'
                        variant={isDestructive ? 'destructive' : 'default'}
                        isBusy={isPending}
                        busyLabel={pendingLabel}
                        disabled={isConfirmDisabled}
                        onClick={handleConfirm}>
                        {confirmLabel}
                    </BusyButton>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
