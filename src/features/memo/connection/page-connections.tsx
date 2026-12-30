'use client'

import { useQuery } from '@tanstack/react-query'
import { CalendarDays, File, Image as ImageIcon, Link2Off, type LucideIcon, Mail, Newspaper, SquarePen, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { getEventColor } from '@entities/hub-calendar/get-event-color'
import { connectionsQueryOptions } from '@entities/hub-memo/hub-memo.query'
import type { ConnectionOf, MemoConnection } from '@entities/hub-memo/hub-memo.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useEventGroups } from '@features/memo/calendar/use-calendar-items'
import { useItemText } from '@features/memo/calendar/use-item-text'
import { createConnectionHref } from '@features/memo/connection/connection-href'
import { useConnectionCommands } from '@features/memo/connection/use-connection-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { formatFileSize } from '@shared/lib/format-file-size'
import { createEventHref } from '@shared/memo/lib/memo-route'

type PageConnectionsProps = { page: MemoPage; onFileOpen: (file: ConnectionOf<'file'>) => void }

const STALE_MS = 60_000
const PRESS_CLASS =
    'flex min-w-0 items-center gap-2 px-2.5 text-start outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'

const getIcon = (connection: MemoConnection): LucideIcon => {
    if (connection.detail === null) return Link2Off
    if (connection.kind === 'file') return connection.detail.type === 'image' ? ImageIcon : File
    return { event: CalendarDays, mail: Mail, article: Newspaper, post: SquarePen }[connection.kind]
}

/** What the user has connected a memo to, above its text. Nobody else sees it. */
export const PageConnections: FC<PageConnectionsProps> = ({ page, onFileOpen }) => {
    const t = useTranslations('memo')
    const locale = useLocale()
    const { connection: network } = useMemoState()
    const groups = useEventGroups()
    const { disconnect } = useConnectionCommands()
    const { formatDays, formatTimes } = useItemText()

    /** One that the hub does not have yet is connected to nothing. */
    const { data = [] } = useQuery({ ...connectionsQueryOptions(page.id), enabled: page.seq > 0, staleTime: STALE_MS })

    if (data.length === 0) return null

    const formatDay = (value: string | null) =>
        value === null ? '' : new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(new Date(value))

    const describe = (connection: MemoConnection): string => {
        if (connection.detail === null) return t('connection.gone')
        if (connection.kind === 'event') {
            const { startDate, endDate } = connection.detail
            return `${formatDays(startDate, endDate, { month: 'short', day: 'numeric', weekday: 'short' })} ${formatTimes(connection.detail)}`
        }
        if (connection.kind === 'mail') {
            const { from, receivedAt } = connection.detail
            return [from?.name ?? from?.address, formatDay(receivedAt)].filter(Boolean).join(', ')
        }
        if (connection.kind === 'article') return formatDay(connection.detail.publishedAt)
        if (connection.kind === 'file') return formatFileSize(connection.detail.sizeBytes)
        return t(`connection.post.${connection.detail.status}`)
    }

    const renderPress = (connection: MemoConnection, content: ReactNode) => {
        if (connection.detail === null) return <span className='flex min-w-0 items-center gap-2 px-2.5'>{content}</span>
        if (connection.kind === 'event')
            return (
                <MemoLink href={createEventHref(connection.uid, connection.detail.startDate)} className={PRESS_CLASS}>
                    {content}
                </MemoLink>
            )
        if (connection.kind === 'file')
            return (
                <button type='button' aria-haspopup='dialog' onClick={() => onFileOpen(connection)} className={PRESS_CLASS}>
                    {content}
                </button>
            )
        return (
            <a href={createConnectionHref(connection, locale)} target='_blank' rel='noopener noreferrer' className={PRESS_CLASS}>
                {content}
                <span className='sr-only'>{t('connection.newTab')}</span>
            </a>
        )
    }

    const renderConnection = (connection: MemoConnection) => {
        const Icon = getIcon(connection)
        const isGone = connection.detail === null
        return (
            <li key={connection.id} className='flex h-8 max-w-full min-w-0 items-stretch border border-border bg-card text-xs'>
                {connection.kind === 'event' && connection.detail !== null ? (
                    <span aria-hidden='true' className={cn('w-1 shrink-0', getEventColor(connection.detail, groups))} />
                ) : null}
                {renderPress(
                    connection,
                    <>
                        <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                        <span className={cn('min-w-0 truncate font-medium', isGone && 'text-muted-foreground line-through')}>{connection.title}</span>
                        <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>{describe(connection)}</span>
                    </>,
                )}
                {network === 'online' ? (
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        aria-label={`${connection.title}: ${t('connection.remove')}`}
                        onClick={() => void disconnect(connection.id)}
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
