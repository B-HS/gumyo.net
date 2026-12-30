'use client'

import { AlarmClock, FileText, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import type { PlacedBar } from '@entities/memo/database/row-bars'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { BarFrame, type BarFrameProps } from '@features/memo/database-view/bar-frame'
import type { BarPlace } from '@features/memo/database-view/month-grid'

type CalendarBarProps = Omit<BarFrameProps, 'isStart' | 'isEnd' | 'style' | 'className'> & {
    item: PlacedBar<CalendarItem>
    /** The background of an event. */
    colorClassName: string | null
    hasMemo: boolean
    place: BarPlace
}

/** Something on the calendar as a bar over its days. */
export const CalendarBar: FC<CalendarBarProps> = ({ item, colorClassName, hasMemo, place, ...bar }) => {
    const t = useTranslations('memo')
    const { getTitle } = useItemText()

    const { isStart, isEnd, time } = item
    const isOver = item.kind === 'row' ? item.isDone : item.kind === 'event' && item.event.status === 'cancelled'
    const Icon = item.kind === 'reminder' ? AlarmClock : Table2

    return (
        <BarFrame
            {...bar}
            slot='calendar-bar'
            kind={item.kind}
            isStart={isStart}
            isEnd={isEnd}
            style={place.style}
            className={place.className}
            linkClassName='gap-1.5 overflow-hidden px-1.5'
            lead={colorClassName === null ? null : <span aria-hidden='true' className={cn('w-1 shrink-0', colorClassName)} />}>
            {item.kind === 'event' ? null : <Icon aria-hidden='true' className='size-3 shrink-0 text-muted-foreground' />}
            {time === null || !isStart ? null : <span className='shrink-0 font-mono text-muted-foreground tabular-nums'>{time}</span>}
            <span
                className={cn(
                    'min-w-0 truncate leading-normal font-medium group-hover/link:underline',
                    isOver && 'text-muted-foreground line-through',
                )}>
                {getTitle(item)}
            </span>
            {hasMemo ? <FileText role='img' aria-label={t('event.hasMemo')} className='ms-auto size-3 shrink-0 text-muted-foreground' /> : null}
        </BarFrame>
    )
}
