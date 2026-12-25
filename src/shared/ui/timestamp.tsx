import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatKstDate, formatKstDateTime, formatKstIso, formatKstTime } from '@shared/lib/date'
import { formatDateOnly, isDateOnly } from '@shared/lib/date-only'

export type TimestampProps = {
    value: string
    format?: 'date' | 'dateTime' | 'time'
    titlePrefix?: string
    className?: string
}

const FORMATTERS = { date: formatKstDate, dateTime: formatKstDateTime, time: formatKstTime } as const satisfies Record<
    NonNullable<TimestampProps['format']>,
    (value: string) => string
>

export const Timestamp: FC<TimestampProps> = ({ value, format = 'dateTime', titlePrefix, className }) => {
    const hasTime = !isDateOnly(value)
    const fullText = hasTime ? formatKstDateTime(value) : formatDateOnly(value)
    const text = hasTime ? FORMATTERS[format](value) : fullText
    const hasTitle = titlePrefix !== undefined || text !== fullText
    const title = hasTitle ? [titlePrefix, fullText].filter(Boolean).join(' ') : undefined

    return (
        <time
            data-slot='timestamp'
            dateTime={hasTime ? formatKstIso(value) : value}
            title={title}
            className={cn('shrink-0 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums', className)}>
            {text}
        </time>
    )
}
