'use client'

import type { CSSProperties, FC, MouseEvent, PointerEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import type { BarChange } from '@entities/memo/database/row-bars'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type RowBarLinkProps = {
    page: MemoPage
    href: string
    /** What the bar shows after the title, as far as there is room. */
    properties: readonly MemoProperty[]
    color: OptionColor | null
    isOpened: boolean
    isDragged: boolean
    /** Puts the words after the bar, for one that is too short to hold them. */
    isBeside?: boolean
    /** A bar that goes on past the edge has no line there. */
    isStart: boolean
    isEnd: boolean
    /** `null` when nobody can move it. */
    onDragStart: ((event: PointerEvent<HTMLElement>, kind: BarChange['kind']) => void) | null
    onClickCapture: (event: MouseEvent) => void
    actions: readonly MemoAction[]
    style?: CSSProperties
    className?: string
}

const HANDLE_CLASS = 'absolute inset-y-0 z-10 w-1.5 cursor-ew-resize touch-none hover:bg-foreground/20'

/** A row as a bar over the days that it takes. A press opens the row, and the ends move the first and the last day. */
export const RowBarLink: FC<RowBarLinkProps> = ({
    page,
    href,
    properties,
    color,
    isOpened,
    isDragged,
    isBeside = false,
    isStart,
    isEnd,
    onDragStart,
    onClickCapture,
    actions,
    style,
    className,
}) => {
    const getName = usePageName()

    return (
        <ActionContextMenu actions={actions}>
            <div
                data-slot='row-bar'
                style={style}
                onClickCapture={onClickCapture}
                onPointerDown={onDragStart === null ? undefined : (event) => onDragStart(event, 'move')}
                className={cn(
                    'relative flex h-6 min-w-0 border-y border-border bg-card',
                    isBeside && 'border-muted-foreground bg-muted-foreground/40',
                    isStart && 'border-s',
                    isEnd && 'border-e',
                    onDragStart !== null && 'cursor-grab',
                    color !== null && ROW_COLOR_CLASS[color],
                    isOpened && 'border-foreground',
                    isDragged && 'z-20 cursor-grabbing opacity-70 ring-1 ring-foreground',
                    className,
                )}>
                <MemoLink
                    href={href}
                    draggable={false}
                    aria-current={isOpened ? 'true' : undefined}
                    className={cn(
                        'group/link flex min-w-0 flex-1 items-center text-2xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                        !isBeside && 'overflow-hidden',
                    )}>
                    <span className={cn('flex items-center gap-2 px-1.5', isBeside ? 'absolute inset-y-0 start-full' : 'min-w-0 overflow-hidden')}>
                        <span
                            className={cn(
                                'leading-normal font-medium group-hover/link:underline',
                                isBeside ? 'whitespace-nowrap' : 'min-w-0 truncate',
                            )}>
                            {getName(page)}
                        </span>
                        {properties.map((property) => {
                            const value = readRowValue(page, property)
                            if (value === null) return null
                            return (
                                <span key={property.id} className='flex shrink-0 items-center text-muted-foreground max-md:hidden'>
                                    <span className='sr-only'>{property.name}</span>
                                    <ValueView property={property} value={value} />
                                </span>
                            )
                        })}
                    </span>
                </MemoLink>
                {onDragStart !== null && isStart ? (
                    <span aria-hidden='true' onPointerDown={(event) => onDragStart(event, 'start')} className={cn(HANDLE_CLASS, 'start-0')} />
                ) : null}
                {onDragStart !== null && isEnd ? (
                    <span aria-hidden='true' onPointerDown={(event) => onDragStart(event, 'end')} className={cn(HANDLE_CLASS, 'end-0')} />
                ) : null}
            </div>
        </ActionContextMenu>
    )
}
