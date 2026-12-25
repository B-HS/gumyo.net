'use client'

import { type FC, type ReactNode, type RefObject, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'

export type SubmitDialogProps = {
    slot: string
    open: boolean
    title: string
    description?: string
    initialFocusRef: RefObject<HTMLElement | null>
    onOpenChange: (open: boolean) => void
    children: (form: { isPending: boolean; submit: (request: Promise<boolean>) => void }) => ReactNode
}

const settle = async (request: Promise<boolean>) => {
    try {
        return await request
    } catch (error) {
        console.error(error)
        return false
    }
}

/**
 * Dialog that stays open and locked until the request given to `submit` settles. It closes only when the request resolves to `true`.
 * The lock is not a transition, because React ends an async transition only together with every other one that is still running.
 * Keep the form state in a component rendered by `children`, so that it is gone once the dialog has closed.
 */
export const SubmitDialog: FC<SubmitDialogProps> = ({ slot, open, title, description, initialFocusRef, onOpenChange, children }) => {
    const [isPending, setIsPending] = useState(false)

    const submit = async (request: Promise<boolean>) => {
        setIsPending(true)
        const isDone = await settle(request)
        setIsPending(false)
        if (isDone) onOpenChange(false)
    }

    const handleOpenAutoFocus = (event: Event) => {
        if (!initialFocusRef.current) return

        event.preventDefault()
        initialFocusRef.current.focus()
    }

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => !isPending && onOpenChange(nextOpen)}>
            <DialogContent data-slot={slot} onOpenAutoFocus={handleOpenAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description ? <DialogDescription>{description}</DialogDescription> : null}
                </DialogHeader>
                {children({ isPending, submit })}
            </DialogContent>
        </Dialog>
    )
}
