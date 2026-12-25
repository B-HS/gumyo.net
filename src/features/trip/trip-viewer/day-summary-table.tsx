import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import type { TripDayDetail } from '@entities/trip/trip/trip.type'
import { formatDateWithWeekday } from '@shared/trip/lib/format-trip-date'
import { RowTable } from '@shared/ui/row-table'

const EMPTY_VALUE = '—'

export type DaySummaryRow = Pick<TripDayDetail, 'id' | 'date' | 'morningSummary' | 'afternoonSummary' | 'eveningSummary'>

export type DaySummaryTableProps = {
    days: readonly DaySummaryRow[]
}

export const DaySummaryTable: FC<DaySummaryTableProps> = ({ days }) => {
    const locale = useLocale()
    const t = useTranslations('tripViewer')

    return (
        <RowTable density='auto'>
            <TableHeader>
                <TableRow>
                    {[t('tableDate'), t('tableMorning'), t('tableAfternoon'), t('tableEvening')].map((label) => (
                        <TableHead key={label} scope='col'>
                            {label}
                        </TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {days.map(({ id, date, morningSummary, afternoonSummary, eveningSummary }) => (
                    <TableRow key={id}>
                        <TableCell className='align-top font-mono text-2xs leading-4'>{formatDateWithWeekday(date, locale)}</TableCell>
                        <TableCell className='min-w-28 align-top whitespace-normal'>{morningSummary ?? EMPTY_VALUE}</TableCell>
                        <TableCell className='min-w-28 align-top whitespace-normal'>{afternoonSummary ?? EMPTY_VALUE}</TableCell>
                        <TableCell className='min-w-28 align-top whitespace-normal'>{eveningSummary ?? EMPTY_VALUE}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </RowTable>
    )
}
