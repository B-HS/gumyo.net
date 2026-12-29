import type { FC } from 'react'
import { formatLocalDate, formatLocalDateTime } from '@shared/lib/date'
import { toDateOnly } from '@shared/lib/date-only'

type MemoTimeProps = { value: string; today: string }

const TIME_LENGTH = 5

/** The time of an edit today, and the date of an earlier one, in the time zone of the browser. */
export const MemoTime: FC<MemoTimeProps> = ({ value, today }) => {
    const full = formatLocalDateTime(value)

    return (
        <time
            dateTime={value}
            title={full}
            className='shrink-0 font-mono text-2xs leading-normal whitespace-nowrap text-muted-foreground tabular-nums'>
            {toDateOnly(new Date(value)) === today ? full.slice(-TIME_LENGTH) : formatLocalDate(value)}
        </time>
    )
}
