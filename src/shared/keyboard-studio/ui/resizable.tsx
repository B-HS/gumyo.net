'use client'

import { type FC, type ReactNode, useId } from 'react'
import { Group, Panel } from 'react-resizable-panels'
import { ResizableHandle } from '@shared/ui/resizable-handle'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type ResizablePane = { content: ReactNode; defaultSize: string; minSize: string }

export type ResizableProps = {
    orientation: 'horizontal' | 'vertical'
    first: ResizablePane
    second: ResizablePane
    handleLabel: string
}

/**
 * Two panes with a handle between them. Sizes need a unit such as `32%`, because a bare number means pixels.
 * The panes stay mounted when the orientation changes, and each orientation remembers its own sizes.
 */
export const Resizable: FC<ResizableProps> = ({ orientation, first, second, handleLabel }) => {
    const baseId = useId()

    return (
        <Group data-slot='resizable' orientation={orientation} className='size-full'>
            <Panel
                id={`${baseId}-first-${orientation}`}
                data-slot='resizable-pane'
                defaultSize={first.defaultSize}
                minSize={first.minSize}
                className='min-h-0 min-w-0'
                style={{ overflow: 'hidden' }}>
                <ScrollFrame className='h-full' viewportClassName='block' contentClassName='contents'>
                    {first.content}
                </ScrollFrame>
            </Panel>
            <ResizableHandle aria-label={handleLabel} className='focus-visible:bg-ring' />
            <Panel
                id={`${baseId}-second-${orientation}`}
                data-slot='resizable-pane'
                defaultSize={second.defaultSize}
                minSize={second.minSize}
                className='min-h-0 min-w-0'
                style={{ overflow: 'hidden' }}>
                <ScrollFrame className='h-full' viewportClassName='block' contentClassName='contents'>
                    {second.content}
                </ScrollFrame>
            </Panel>
        </Group>
    )
}
