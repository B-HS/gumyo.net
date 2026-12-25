'use client'

import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type OptionRowProps = PropsWithChildren<{
    id: string
    isActive: boolean
    isSelected?: boolean
    isDisabled?: boolean
    onActivate: () => void
    onChoose: () => void
}>

/**
 * One row of the combobox list. Pressing it keeps the focus in the search box.
 */
export const OptionRow: FC<OptionRowProps> = ({ id, isActive, isSelected = false, isDisabled = false, onActivate, onChoose, children }) => (
    <button
        id={id}
        type='button'
        role='option'
        tabIndex={-1}
        aria-selected={isSelected}
        aria-disabled={isDisabled || undefined}
        onPointerMove={onActivate}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onChoose}
        className={cn(
            'flex h-7 w-full items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-start text-xs leading-none outline-none transition-colors [&_svg]:block [&_svg]:size-3 [&_svg]:shrink-0',
            isActive && 'bg-muted',
            isDisabled && 'cursor-default opacity-40',
        )}>
        {children}
    </button>
)
