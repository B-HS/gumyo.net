import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import type { TripDayDetail } from '@entities/trip/trip/trip.type'
import { formatPrintDate } from '@features/trip/trip-print/format-print-date'

export type TripPrintDayTableProps = { days: readonly TripDayDetail[] }

const EMPTY_VALUE = '—'
const LINE_CLASS = 'border-foreground/15 not-first:border-s'
const HEAD_CLASS = `${LINE_CLASS} h-auto bg-muted p-1.5 text-3xs font-medium tracking-normal whitespace-normal text-foreground normal-case first:w-[25mm]`
const CELL_CLASS = `${LINE_CLASS} border-t bg-card p-1.5 align-top break-keep whitespace-normal`

export const TripPrintDayTable: FC<TripPrintDayTableProps> = ({ days }) => {
    const t = useTranslations('tripPrint')
    const locale = useLocale()

    return (
        <div className='trip-print-info-table'>
            <Table className='table-fixed border-separate border-spacing-0 text-3xs'>
                <TableHeader>
                    <TableRow>
                        {[t('tableDate'), t('tableMorning'), t('tableAfternoon'), t('tableEvening')].map((label) => (
                            <TableHead key={label} scope='col' className={HEAD_CLASS}>
                                {label}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {days.map(({ id, date, morningSummary, afternoonSummary, eveningSummary }) => (
                        <TableRow key={id}>
                            <TableCell className={`${CELL_CLASS} font-mono`}>{formatPrintDate(date, locale)}</TableCell>
                            <TableCell className={CELL_CLASS}>{morningSummary ?? EMPTY_VALUE}</TableCell>
                            <TableCell className={CELL_CLASS}>{afternoonSummary ?? EMPTY_VALUE}</TableCell>
                            <TableCell className={CELL_CLASS}>{eveningSummary ?? EMPTY_VALUE}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}
