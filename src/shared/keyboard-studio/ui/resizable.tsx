'use client'

import { type FC, type ReactNode, useId } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'

export type ResizablePane = { content: ReactNode; defaultSize: string; minSize: string }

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
                className='min-h-0 min-w-0'>
                {first.content}
            </Panel>
            <Separator
                data-slot='resizable-handle'
                aria-label={handleLabel}
                className='relative w-px shrink-0 bg-border transition-colors outline-none after:absolute after:inset-y-0 after:-inset-x-1.5 hover:bg-ring focus-visible:bg-ring aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:inset-x-0 aria-[orientation=horizontal]:after:-inset-y-1.5'
            />
            <Panel
                id={`${baseId}-second-${orientation}`}
                data-slot='resizable-pane'
                defaultSize={second.defaultSize}
                minSize={second.minSize}
                className='min-h-0 min-w-0'>
                {second.content}
            </Panel>
        </Group>
    )
}
