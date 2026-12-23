'use client'

import type { FC } from 'react'
import { Group, Panel, Separator, type GroupProps, type PanelProps, type SeparatorProps } from 'react-resizable-panels'
import { cn } from '@lib/utils'

export const ResizablePanelGroup: FC<GroupProps> = ({ className, ...props }) => (
    <Group data-slot='resizable-panel-group' className={cn('flex h-full w-full aria-[orientation=vertical]:flex-col', className)} {...props} />
)

export const ResizablePanel: FC<PanelProps> = (props) => <Panel data-slot='resizable-panel' {...props} />

export const ResizableHandle: FC<SeparatorProps> = ({ className, ...props }) => (
    <Separator
        data-slot='resizable-handle'
        className={cn(
            'relative w-px shrink-0 bg-border outline-none after:absolute after:inset-y-0 after:-inset-x-1.5 focus-visible:bg-ring aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-inset-y-1.5',
            className,
        )}
        {...props}
    />
)
