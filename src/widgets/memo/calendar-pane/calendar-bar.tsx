'use client'

import { AlarmClock, FileText, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, MouseEvent, PointerEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import type { BarChange, PlacedBar } from '@entities/memo/database/row-bars'
import { useItemText } from '@features/memo/calendar/use-item-text'
import type { BarPlace } from '@features/memo/database-view/month-grid'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'

type CalendarBarProps = {
    item: PlacedBar<CalendarItem>
    href: string
    /** The background of an event. */
    colorClassName: string | null
    hasMemo: boolean
    isOpened: boolean
    isDragged: boolean
    /** `null` when nobody can move it now. */
    onDragStart: ((event: PointerEvent<HTMLElement>, kind: BarChange['kind']) => void) | null
    onClickCapture: (event: MouseEvent) => void
    actions: readonly MemoAction[]
    place: BarPlace
}

const HANDLE_CLASS = 'absolute inset-y-0 z-10 w-1.5 cursor-ew-resize touch-none hover:bg-foreground/20'

/** Something on the calendar as a bar over its days. A press opens it, and the ends move the first and the last day. */
export const CalendarBar: FC<CalendarBarProps> = ({
    item,
    href,
    colorClassName,
    hasMemo,
    isOpened,
    isDragged,
    onDragStart,
    onClickCapture,
    actions,
    place,
}) => {
    const t = useTranslations('memo')
    const { getTitle } = useItemText()

    const { isStart, isEnd, time } = item
    const isOver = item.kind === 'row' ? item.isDone : item.kind === 'event' && item.event.status === 'cancelled'
    const Icon = item.kind === 'reminder' ? AlarmClock : Table2

    return (
        <ActionContextMenu actions={actions}>
            <div
                data-slot='calendar-bar'
                data-kind={item.kind}
                style={place.style}
                onClickCapture={onClickCapture}
                onPointerDown={onDragStart === null ? undefined : (event) => onDragStart(event, 'move')}
                className={cn(
                    'relative flex h-6 min-w-0 border-y border-border bg-card',
                    isStart && 'border-s',
                    isEnd && 'border-e',
                    onDragStart !== null && 'cursor-grab',
                    isOpened && 'border-foreground',
                    isDragged && 'z-20 cursor-grabbing opacity-70 ring-1 ring-foreground',
                    place.className,
                )}>
                {colorClassName === null ? null : <span aria-hidden='true' className={cn('w-1 shrink-0', colorClassName)} />}
                <MemoLink
                    href={href}
                    draggable={false}
                    aria-current={isOpened ? 'true' : undefined}
                    className='group/link flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden px-1.5 text-2xs outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    {item.kind === 'event' ? null : <Icon aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' />}
                    {time === null || !isStart ? null : <span className='shrink-0 font-mono text-muted-foreground tabular-nums'>{time}</span>}
                    <span
                        className={cn(
                            'min-w-0 truncate leading-normal font-medium group-hover/link:underline',
                            isOver && 'text-muted-foreground line-through',
                        )}>
                        {getTitle(item)}
                    </span>
                    {hasMemo ? (
                        <FileText role='img' aria-label={t('event.hasMemo')} className='ms-auto size-3 shrink-0 text-muted-foreground' />
                    ) : null}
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
