'use client'

import { FileText, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { ConnectedPageOf } from '@entities/hub-memo/hub-memo.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { formatDateOnly } from '@shared/lib/date-only'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type ConnectedPageRowProps = {
    connected: ConnectedPageOf<'event'>
    /** The day of the calendar that the memo opens beside. */
    day: string
    hasDate: boolean
    /** `null` when nothing can be changed now. */
    onDisconnect: (() => void) | null
}

/** A memo that an event is connected to. */
export const ConnectedPageRow: FC<ConnectedPageRowProps> = ({ connected, day, hasDate, onDisconnect }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    const page = pages.get(connected.page.id)
    const title = page === undefined ? connected.page.title : getName(page)

    return (
        <li className='flex min-h-11 items-stretch border-b border-border bg-card'>
            <MemoLink
                href={createPageHref(connected.page.id, { type: 'calendar', day, event: null })}
                className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <FileText aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                <span className='min-w-0 flex-1 truncate text-xs leading-normal font-medium'>{title}</span>
                {hasDate && connected.occurrenceDate !== null ? (
                    <time dateTime={connected.occurrenceDate} className='shrink-0 font-mono text-2xs text-muted-foreground tabular-nums'>
                        {formatDateOnly(connected.occurrenceDate)}
                    </time>
                ) : null}
            </MemoLink>
            {onDisconnect === null ? null : (
                <BarIconButton label={`${title}: ${t('connection.remove')}`} onClick={onDisconnect} className='h-auto'>
                    <X aria-hidden='true' />
                </BarIconButton>
            )}
        </li>
    )
}
