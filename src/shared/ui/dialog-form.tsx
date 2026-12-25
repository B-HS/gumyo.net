'use client'

import type { FC, PropsWithChildren, SubmitEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DialogClose, DialogFooter } from '@sharpening/core/components/dialog'
import { BusyButton } from '@shared/ui/busy-button'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type DialogFormProps = PropsWithChildren<{
    submitLabel: string
    cancelLabel: string
    busyLabel?: string
    canSubmit: boolean
    isPending?: boolean
    onSubmit: () => void
}>

/**
 * Form of a dialog with its cancel and submit buttons. The submit event does not reach a form around the dialog,
 * and the Enter that ends a Hangul or kana composition does not submit.
 */
export const DialogForm: FC<DialogFormProps> = ({ submitLabel, cancelLabel, busyLabel, canSubmit, isPending = false, onSubmit, children }) => {
    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        event.stopPropagation()
        if (canSubmit && !isPending) onSubmit()
    }

    return (
        <form noValidate onSubmit={handleSubmit} onKeyDown={preventComposingEnter} className='flex min-h-0 flex-col'>
            {children}
            <DialogFooter>
                <DialogClose asChild>
                    <Button type='button' variant='ghost' size='sm' disabled={isPending}>
                        {cancelLabel}
                    </Button>
                </DialogClose>
                <BusyButton type='submit' disabled={!canSubmit} isBusy={isPending} busyLabel={busyLabel}>
                    {submitLabel}
                </BusyButton>
            </DialogFooter>
        </form>
    )
}
