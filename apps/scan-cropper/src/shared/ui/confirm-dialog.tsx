'use client'

import type { FC } from 'react'
import { Dialog } from 'radix-ui'
import { Button } from '@shared/ui/button'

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
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
            <Dialog.Overlay className='fixed inset-0 z-50 bg-foreground/20 backdrop-blur-[2px]' />
            <Dialog.Content className='fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-border bg-background p-4 outline-none'>
                <Dialog.Title className='text-sm font-medium tracking-tight'>{title}</Dialog.Title>
                <Dialog.Description className='mt-2 text-[11px] leading-5 text-muted-foreground'>{description}</Dialog.Description>
                <div className='mt-5 flex justify-end gap-2'>
                    <Dialog.Close asChild>
                        <Button variant='ghost' size='sm'>
                            {cancelLabel}
                        </Button>
                    </Dialog.Close>
                    <Button size='sm' onClick={onConfirm}>
                        {confirmLabel}
                    </Button>
                </div>
            </Dialog.Content>
        </Dialog.Portal>
    </Dialog.Root>
)
