'use client'

import type { FC, PropsWithChildren } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@sharpening/core/components/dialog'

type PeekDialogProps = PropsWithChildren<{ name: string; onClose: () => void }>

const TEXT_SELECTOR = '.ProseMirror'

/** A memo over the middle of the screen, which keeps what is below it. On a phone it takes all of it. */
export const PeekDialog: FC<PeekDialogProps> = ({ name, onClose, children }) => (
    <Dialog open onOpenChange={(isOpen) => (isOpen ? undefined : onClose())}>
        <DialogContent
            hasCloseButton={false}
            aria-describedby={undefined}
            data-slot='peek-dialog'
            onEscapeKeyDown={(event) => {
                if (event.target instanceof Element && event.target.closest(TEXT_SELECTOR) !== null) event.preventDefault()
            }}
            className='h-[min(60rem,calc(100dvh-4rem))] max-w-4xl bg-background text-foreground max-md:h-dvh max-md:max-h-none max-md:w-full max-md:overflow-y-auto max-md:border-0 md:overflow-hidden'>
            <DialogTitle className='sr-only'>{name}</DialogTitle>
            {children}
        </DialogContent>
    </Dialog>
)
