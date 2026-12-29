'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { CalendarItem } from '@entities/memo/calendar/calendar-items'
import { useSourceName } from '@features/memo/database/use-source-name'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { fromDateOnly } from '@shared/lib/date-only'

type EventPeriod = { startDate: string; endDate: string; startTime?: string | null; endTime?: string | null; isAllDay: boolean }

/** What things on the calendar are called, and when they are. */
export const useItemText = () => {
    const locale = useLocale()
    const t = useTranslations('memo')
    const getName = usePageName()
    const getSourceName = useSourceName()

    const formatDays = (from: string, to: string, options: Intl.DateTimeFormatOptions = { dateStyle: 'full' }) => {
        const format = new Intl.DateTimeFormat(locale, options)
        const [start, end] = [fromDateOnly(from), fromDateOnly(to)]
        if (start === undefined || end === undefined) return ''
        return from === to ? format.format(start) : format.formatRange(start, end)
    }

    const getTitle = (item: CalendarItem) => (item.kind === 'event' ? item.event.title : getName(item.page))

    const describe = (item: CalendarItem) => {
        if (item.kind === 'event') return item.event.location ?? null
        return item.kind === 'reminder' ? t('reminder') : getSourceName(item.source)
    }

    const formatTimes = ({ startTime, endTime, isAllDay }: EventPeriod) =>
        isAllDay ? t('event.allDay') : [startTime, endTime].filter(Boolean).join(' – ')

    return { formatDays, formatTimes, getTitle, describe }
}
