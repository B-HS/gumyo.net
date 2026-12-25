'use client'

import type { ComponentProps, FC, MouseEvent, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'

export type BusyButtonProps = Omit<ComponentProps<typeof Button>, 'asChild'> & { isBusy: boolean; busyLabel?: string; icon?: ReactNode }

/**
 * Button that keeps its text and focus while work is in progress. `busyLabel` names the spinner. Pass `disabled` for any other reason to block it.
 */
export const BusyButton: FC<BusyButtonProps> = ({ isBusy, busyLabel, icon, size = 'sm', className, children, onClick, ...props }) => {
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        if (isBusy) {
            event.preventDefault()
            return
        }

        onClick?.(event)
    }

    return (
        <Button
            data-slot='busy-button'
            size={size}
            {...props}
            {...(isBusy && { 'aria-busy': true, 'aria-disabled': true })}
            className={cn(className, isBusy && 'cursor-progress opacity-40 active:translate-y-0')}
            onClick={handleClick}>
            {isBusy ? <Spinner label={busyLabel} aria-hidden={busyLabel === undefined} className='size-3.5 text-current' /> : icon}
            {children}
        </Button>
    )
}
