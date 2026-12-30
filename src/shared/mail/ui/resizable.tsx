'use client'

import type { FC } from 'react'
import { Group, type GroupProps, Panel, type PanelProps } from 'react-resizable-panels'
import { cn } from '@sharpening/core/lib/cn'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

/** Stays transparent until hydration, because the saved layout is known only in the browser. */
export const ResizablePanelGroup: FC<GroupProps> = ({ className, ...props }) => {
    const isHydrated = useIsHydrated()

    return (
        <Group
            data-slot='resizable-panel-group'
            className={cn('flex h-full w-full aria-[orientation=vertical]:flex-col', !isHydrated && 'opacity-0', className)}
            {...props}
        />
    )
}

/** Its content fills the panel. When the panel is too low for that, the panel scrolls. */
export const ResizablePanel: FC<PanelProps> = ({ children, ...props }) => (
    <Panel data-slot='resizable-panel' {...props} style={{ overflow: 'hidden' }}>
        <ScrollFrame className='h-full' viewportClassName='block' contentClassName='contents'>
            {children}
        </ScrollFrame>
    </Panel>
)
