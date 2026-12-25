'use client'

import { RotateCw } from 'lucide-react'
import { type FC, type RefObject, useTransition } from 'react'
import { BusyButton } from '@shared/ui/busy-button'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type RetryButtonProps = {
    label: string
    busyLabel?: string
    isRetrying?: boolean
    nextFocusRef?: RefObject<HTMLElement | null>
    onRetry: () => void | Promise<unknown>
}

/**
 * Stays busy until `onRetry` settles. A rejection is logged and the button can be pressed again.
 * A retry that works takes the button off the screen. Pass the loaded section as `nextFocusRef`, with `tabIndex={-1}`, or the keyboard focus is lost with it.
 */
export const RetryButton: FC<RetryButtonProps> = ({ label, busyLabel, isRetrying = false, nextFocusRef, onRetry }) => {
    const [isPending, startTransition] = useTransition()
    const handoffRef = useFocusHandoff(() => () => nextFocusRef?.current)

    const retry = async () => {
        try {
            await onRetry()
        } catch (error) {
            console.error(error)
        }
    }

    return (
        <BusyButton
            ref={handoffRef}
            data-slot='retry-button'
            type='button'
            variant='outline'
            isBusy={isPending || isRetrying}
            busyLabel={busyLabel}
            icon={<RotateCw aria-hidden='true' />}
            onClick={() => startTransition(retry)}>
            {label}
        </BusyButton>
    )
}
