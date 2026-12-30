'use client'

import { type ComponentProps, type FC, type RefObject, useRef } from 'react'
import type { VirtualScrollOrientation } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { SCROLLBAR_SPACE_CLASS } from '@shared/ui/scrollbar-space.constant'
import { Scrollbar } from '@shared/ui/scrollbar.client'

export type ScrollFrameProps = Omit<ComponentProps<'div'>, 'ref'> & {
    orientation?: VirtualScrollOrientation
    /** Reaches the element that scrolls. The other attributes go to that element too, `className` to the frame around it. */
    viewportRef?: RefObject<HTMLDivElement | null>
    viewportClassName?: string
    contentClassName?: string
}

const OVERFLOW_CLASS_NAME = {
    vertical: 'overflow-x-hidden overflow-y-auto',
    horizontal: 'overflow-x-auto overflow-y-hidden',
    both: 'overflow-auto',
} as const satisfies Record<VirtualScrollOrientation, string>

/** Scroll area with the scrollbar of Sharpening over it. Give the frame a size or a `max-h-*`. The size of the content is watched, so it may grow later. */
export const ScrollFrame: FC<ScrollFrameProps> = ({
    orientation = 'vertical',
    viewportRef,
    className,
    viewportClassName,
    contentClassName,
    children,
    ...viewportProps
}) => {
    const ownViewportRef = useRef<HTMLDivElement>(null)
    const targetRef = viewportRef ?? ownViewportRef

    return (
        <div data-slot='scroll-frame' className={cn('relative flex min-h-0 min-w-0 flex-col print:block', SCROLLBAR_SPACE_CLASS, className)}>
            <div
                data-slot='scroll-frame-viewport'
                {...viewportProps}
                ref={targetRef}
                className={cn(
                    'relative flex min-h-0 min-w-0 flex-auto flex-col [scrollbar-width:none] focus-visible:-outline-offset-1 print:block print:overflow-visible [&::-webkit-scrollbar]:hidden',
                    OVERFLOW_CLASS_NAME[orientation],
                    viewportClassName,
                )}>
                <div className={cn('min-w-0 shrink-0 grow', contentClassName)}>{children}</div>
            </div>
            <Scrollbar targetRef={targetRef} orientation={orientation} />
        </div>
    )
}
