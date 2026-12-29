'use client'

import { AlarmClock, FileText, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'

type AgendaRowProps = {
    item: CalendarItem
    day: string
    href: string
    colorClassName: string | null
    hasMemo: boolean
    isSelected: boolean
    actions: readonly MemoAction[]
}

/** Something on one day, as a row of the list. */
export const AgendaRow: FC<AgendaRowProps> = ({ item, day, href, colorClassName, hasMemo, isSelected, actions }) => {
    const t = useTranslations('memo')
    const { getTitle, describe } = useItemText()

    const isOver = item.kind === 'row' ? item.isDone : item.kind === 'event' && item.event.status === 'cancelled'
    const Icon = item.kind === 'reminder' ? AlarmClock : Table2
    const detail = describe(item)
    const time = item.time ?? t(item.from < day ? 'event.on' : 'event.allDay')

    return (
        <li className={cn('border-b border-border', isSelected ? 'bg-foreground/8' : 'bg-card')}>
            <ActionContextMenu actions={actions}>
                <MemoLink
                    href={href}
                    data-kind={item.kind}
                    aria-current={isSelected ? 'true' : undefined}
                    className='flex min-h-12 items-stretch gap-3 py-2 ps-3.5 pe-3.5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    <span
                        className={cn(
                            'flex w-10 shrink-0 items-center text-2xs text-muted-foreground',
                            item.time !== null && 'font-mono tabular-nums',
                        )}>
                        {time}
                    </span>
                    <span aria-hidden='true' className={cn('w-1 shrink-0', colorClassName ?? 'bg-border')} />
                    <span className='flex min-w-0 flex-1 flex-col justify-center gap-0.5'>
                        <span className={cn('truncate text-xs leading-normal font-medium', isOver && 'text-muted-foreground line-through')}>
                            {getTitle(item)}
                        </span>
                        {detail === null || detail === '' ? null : (
                            <span className='truncate text-2xs leading-normal text-muted-foreground'>{detail}</span>
                        )}
                    </span>
                    {hasMemo ? (
                        <FileText role='img' aria-label={t('event.hasMemo')} className='size-3.5 shrink-0 self-center text-muted-foreground' />
                    ) : null}
                    {item.kind === 'event' ? null : <Icon aria-hidden='true' className='size-3.5 shrink-0 self-center text-muted-foreground' />}
                </MemoLink>
            </ActionContextMenu>
        </li>
    )
}
