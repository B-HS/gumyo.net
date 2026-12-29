import type { FC } from 'react'
import { formatLocalDate, formatLocalDateTime } from '@shared/lib/date'
import { toDateOnly } from '@shared/lib/date-only'

type MemoTimeProps = {
    value: string
    today: string
    /** Leaves the date out, where it stands above. */
    isTimeOnly?: boolean
    /** Shows the date and the time, whatever the day. */
    isWhole?: boolean
}

const TIME_LENGTH = 5

/** The time of an edit today, and the date of an earlier one, in the time zone of the browser. */
export const MemoTime: FC<MemoTimeProps> = ({ value, today, isTimeOnly = false, isWhole = false }) => {
    const full = formatLocalDateTime(value)

    const isToday = toDateOnly(new Date(value)) === today
    const brief = isTimeOnly || isToday ? full.slice(-TIME_LENGTH) : formatLocalDate(value)

    return (
        <time
            dateTime={value}
            title={full}
            className='shrink-0 font-mono text-2xs leading-normal whitespace-nowrap text-muted-foreground tabular-nums'>
            {isWhole ? full : brief}
        </time>
    )
}
