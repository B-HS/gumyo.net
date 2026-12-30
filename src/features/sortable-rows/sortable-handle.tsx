'use client'

import { GripVertical } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'

type SortableHandleProps = Omit<ComponentProps<typeof Button>, 'type' | 'variant' | 'children' | 'aria-label'> & { label: string }

/** The grip that moves a row, by dragging or with the keyboard. */
export const SortableHandle: FC<SortableHandleProps> = ({ label, size = 'icon-xs', className, ...props }) => (
    <Button
        type='button'
        variant='ghost'
        size={size}
        aria-label={label}
        className={cn('cursor-grab touch-none text-muted-foreground', className)}
        {...props}>
        <GripVertical aria-hidden='true' />
    </Button>
)
