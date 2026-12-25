import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { ReportListItem } from '@entities/trender/report/report.schema'
import { formatDateOnly, formatDateOnlyMonthDay } from '@shared/lib/date-only'

type ReportPeriodProps = { report: Pick<ReportListItem, 'kind' | 'periodStart' | 'periodEnd'>; className?: string }

const YEAR_LENGTH = 4

/** Last day of a daily report, or both ends of a weekly one. A narrow column breaks the line only after the dash. */
export const ReportPeriod: FC<ReportPeriodProps> = ({ report: { kind, periodStart, periodEnd }, className }) => {
    const isRange = kind === 'weekly' && periodStart !== periodEnd
    const isSameYear = periodStart.slice(0, YEAR_LENGTH) === periodEnd.slice(0, YEAR_LENGTH)

    return (
        <span data-slot='report-period' className={cn('font-mono tabular-nums', className)}>
            {isRange ? (
                <>
                    <span className='whitespace-nowrap'>
                        <time dateTime={periodStart}>{formatDateOnly(periodStart)}</time> –
                    </span>{' '}
                </>
            ) : null}
            <time dateTime={periodEnd} className='whitespace-nowrap'>
                {isRange && isSameYear ? formatDateOnlyMonthDay(periodEnd) : formatDateOnly(periodEnd)}
            </time>
        </span>
    )
}
