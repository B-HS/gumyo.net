'use client'

import { useQuery } from '@tanstack/react-query'
import { CalendarDays, CalendarX2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoConnection } from '@entities/memo/connection/connection.schema'
import { connectionsQueryOptions } from '@entities/memo/connection/connection.query'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getEventColor } from '@features/memo/calendar/item-color'
import { useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useConnectionCommands } from '@features/memo/calendar/use-connection-commands'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { createEventHref } from '@shared/memo/lib/memo-route'

const STALE_MS = 60_000

/** What the user has connected a memo to, above its text. Nobody else sees it. */
export const PageConnections: FC<{ page: MemoPage }> = ({ page }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()
    const groups = useEventGroups()
    const { disconnect } = useConnectionCommands()
    const { formatDays, formatTimes } = useItemText()

    /** One that the hub does not have yet is connected to nothing. */
    const { data = [] } = useQuery({ ...connectionsQueryOptions(page.id), enabled: page.seq > 0, staleTime: STALE_MS })

    if (data.length === 0) return null

    const renderConnection = ({ id, uid, title, detail }: MemoConnection) => {
        const content = (
            <>
                {detail === null ? (
                    <CalendarX2 aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                ) : (
                    <CalendarDays aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                )}
                <span className={cn('min-w-0 truncate font-medium', detail === null && 'text-muted-foreground line-through')}>{title}</span>
                <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                    {detail === null
                        ? t('connection.gone')
                        : `${formatDays(detail.startDate, detail.endDate, { month: 'short', day: 'numeric', weekday: 'short' })} ${formatTimes(detail)}`}
                </span>
            </>
        )
        return (
            <li key={id} className='flex h-8 max-w-full min-w-0 items-stretch border border-border bg-card text-xs'>
                <span aria-hidden='true' className={cn('w-1 shrink-0', detail === null ? 'bg-border' : getEventColor(detail, groups))} />
                {detail === null ? (
                    <span className='flex min-w-0 items-center gap-2 px-2.5'>{content}</span>
                ) : (
                    <MemoLink
                        href={createEventHref(uid, detail.startDate)}
                        className='flex min-w-0 items-center gap-2 px-2.5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        {content}
                    </MemoLink>
                )}
                {connection === 'online' ? (
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={`${title}: ${t('connection.remove')}`}
                        onClick={() => void disconnect(id)}
                        className='h-auto w-7 shrink-0 border-s border-border text-muted-foreground print:hidden'>
                        <X aria-hidden='true' />
                    </Button>
                ) : null}
            </li>
        )
    }

    return (
        <section aria-label={t('connection.title')} title={t('connection.isPrivate')} data-slot='page-connections'>
            <ul className='flex flex-wrap gap-1.5'>{data.map(renderConnection)}</ul>
        </section>
    )
}
