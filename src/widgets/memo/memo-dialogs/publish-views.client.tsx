'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { listVisitDays, VISIT_DAYS } from '@entities/memo/publication/visits'
import { visitsQueryOptions } from '@entities/memo/publication/publication.query'
import { useToday } from '@shared/hooks/use-today'
import { formatDateOnly } from '@shared/lib/date-only'

type PublishViewsProps = { pageId: string; className?: string }

const PERCENT = 100

/** How often a published page was opened. Only its owner sees that, and nobody sees who it was. */
export const PublishViews: FC<PublishViewsProps> = ({ pageId, className }) => {
    const t = useTranslations('memo')
    const today = useToday()
    const { data } = useQuery(visitsQueryOptions(pageId))
    if (data === undefined || today === null) return null

    const days = listVisitDays(data.days, today)
    const most = Math.max(...days.map(({ count }) => count), 1)
    const recent = days.reduce((sum, { count }) => sum + count, 0)

    return (
        <div className={cn('flex items-end justify-between gap-4', className)}>
            <dl className='flex shrink-0 flex-col gap-1'>
                <dt className='text-xs leading-4 font-medium'>{t('publishViews')}</dt>
                <dd className='font-mono text-lg leading-6 tabular-nums'>{data.total.toLocaleString()}</dd>
                <dd className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                    {t('publishViewsRecent', { days: VISIT_DAYS, count: recent })}
                </dd>
            </dl>
            <div aria-hidden='true' className='flex h-12 min-w-0 flex-1 items-end justify-end gap-px'>
                {days.map(({ date, count }) => (
                    <span
                        key={date}
                        title={`${formatDateOnly(date)} ${count}`}
                        style={{ height: `${(count / most) * PERCENT}%` }}
                        className={cn('min-h-px max-w-2 flex-1', count === 0 ? 'bg-border' : 'bg-foreground')}
                    />
                ))}
            </div>
        </div>
    )
}
