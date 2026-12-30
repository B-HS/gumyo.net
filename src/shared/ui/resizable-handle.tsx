'use client'

import type { FC } from 'react'
import { Separator, type SeparatorProps } from 'react-resizable-panels'
import { cn } from '@sharpening/core/lib/cn'

/** Line between two panels that changes their sizes. */
export const ResizableHandle: FC<SeparatorProps> = ({ className, ...props }) => (
    <Separator
        data-slot='resizable-handle'
        className={cn(
            "relative flex w-px shrink-0 items-center justify-center bg-border outline-none transition-colors duration-150 ease-standard after:absolute after:inset-y-0 after:-inset-x-1.5 after:content-[''] hover:bg-ring focus-visible:bg-signal data-[separator=active]:bg-ring data-[separator=hover]:bg-ring aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-inset-y-1.5",
            className,
        )}
        {...props}
    />
)
