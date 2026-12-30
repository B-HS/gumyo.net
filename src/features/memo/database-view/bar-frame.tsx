'use client'

import type { CSSProperties, FC, MouseEvent, PointerEvent, PropsWithChildren, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { BarChange } from '@entities/memo/database/row-bars'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'

export type BarFrameProps = {
    href: string
    isOpened: boolean
    isDragged: boolean
    /** A bar that goes on past the edge has no line there. */
    isStart: boolean
    isEnd: boolean
    /** `null` when nobody can move it now. */
    onDragStart: ((event: PointerEvent<HTMLElement>, kind: BarChange['kind']) => void) | null
    onClickCapture: (event: MouseEvent) => void
    actions: readonly MemoAction[]
    style?: CSSProperties
    className?: string
}

type BarFrameOwnProps = PropsWithChildren<BarFrameProps> & {
    slot: string
    kind?: string
    /** The colors of the bar, which the line of an opened one goes over. */
    toneClassName?: string
    linkClassName?: string
    /** Stands before the link, at the start of the bar. */
    lead?: ReactNode
}

/** A bar over the days that something takes. A press opens it, and the ends move the first and the last day. */
export const BarFrame: FC<BarFrameOwnProps> = ({
    href,
    isOpened,
    isDragged,
    isStart,
    isEnd,
    onDragStart,
    onClickCapture,
    actions,
    style,
    className,
    slot,
    kind,
    toneClassName,
    linkClassName,
    lead,
    children,
}) => {
    const renderHandle = (end: 'start' | 'end') =>
        onDragStart === null ? null : (
            <span
                aria-hidden='true'
                onPointerDown={(event) => onDragStart(event, end)}
                className={cn(
                    'absolute inset-y-0 z-10 w-1.5 cursor-ew-resize touch-none hover:bg-foreground/20',
                    end === 'start' ? 'start-0' : 'end-0',
                )}
            />
        )

    return (
        <ActionContextMenu actions={actions}>
            <div
                data-slot={slot}
                data-kind={kind}
                style={style}
                onClickCapture={onClickCapture}
                onPointerDown={onDragStart === null ? undefined : (event) => onDragStart(event, 'move')}
                className={cn(
                    'relative flex h-6 min-w-0 border-y border-border bg-card',
                    isStart && 'border-s',
                    isEnd && 'border-e',
                    onDragStart !== null && 'cursor-grab',
                    toneClassName,
                    isOpened && 'border-foreground',
                    isDragged && 'z-20 cursor-grabbing opacity-70 ring-1 ring-foreground',
                    className,
                )}>
                {lead}
                <MemoLink
                    href={href}
                    draggable={false}
                    aria-current={isOpened ? 'true' : undefined}
                    className={cn(
                        'group/link flex min-w-0 flex-1 items-center text-2xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                        linkClassName,
                    )}>
                    {children}
                </MemoLink>
                {isStart ? renderHandle('start') : null}
                {isEnd ? renderHandle('end') : null}
            </div>
        </ActionContextMenu>
    )
}
