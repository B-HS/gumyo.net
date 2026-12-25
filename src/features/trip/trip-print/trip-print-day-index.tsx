import { useLocale } from 'next-intl'
import type { FC } from 'react'
import type { TripDayDetail } from '@entities/trip/trip/trip.type'
import { formatPrintDate } from '@features/trip/trip-print/format-print-date'
import { formatDayNumber } from '@shared/trip/lib/format-trip-date'

export type TripPrintDayIndexProps = { days: readonly TripDayDetail[] }

export const TripPrintDayIndex: FC<TripPrintDayIndexProps> = ({ days }) => {
    const locale = useLocale()

    return (
        <ol className='grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3'>
            {days.map((day, index) => (
                <li key={day.id} className='flex min-w-0 items-baseline gap-2 text-2xs leading-snug'>
                    <span className='shrink-0 font-mono text-[10px] text-foreground/45 tabular-nums'>{formatDayNumber(index)}</span>
                    <span className='min-w-0 truncate'>{day.title}</span>
                    <time dateTime={day.date} className='ml-auto shrink-0 font-mono text-[10px] text-foreground/50 tabular-nums'>
                        {formatPrintDate(day.date, locale)}
                    </time>
                </li>
            ))}
        </ol>
    )
}
