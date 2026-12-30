'use client'

import type { FC, PropsWithChildren } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@sharpening/core/components/dialog'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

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
            className='h-[min(60rem,calc(100dvh-4rem))] max-w-4xl bg-background text-foreground overflow-hidden max-md:h-dvh max-md:max-h-none max-md:w-full max-md:border-0'>
            <DialogTitle className='sr-only'>{name}</DialogTitle>
            <ScrollFrame className='flex-1' viewportClassName='md:overflow-hidden' contentClassName='flex flex-col md:contents'>
                {children}
            </ScrollFrame>
        </DialogContent>
    </Dialog>
)
