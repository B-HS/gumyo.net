'use client'

import { Plus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { canMoveBars, type DateSource, listMonthWeeks, placeBars, type PlacedBar, readRowBar } from '@entities/memo/database/row-bars'
import { addMonthsToDateOnly } from '@entities/memo/database/row-period'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useBarActions } from '@features/memo/database-view/use-bar-actions'
import { useBarDrag } from '@features/memo/database-view/use-bar-drag'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { addDaysToDateOnly, countDaysBetweenDateOnly, fromDateOnly } from '@shared/lib/date-only'
import { PeriodBar } from '@widgets/memo/database-pane/period-bar'
import { RowBarLink } from '@widgets/memo/database-pane/row-bar-link'

type DatabaseCalendarProps = {
    label: string
    rows: readonly MemoPage[]
    dates: DateSource
    properties: readonly MemoProperty[]
    isReadOnly: boolean
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
    /** `null` when nobody can write the day. */
    onRowCreate: ((day: string) => void) | null
}

const DAYS_OF_WEEK = 7
const LANES = 4
const MONTH_LENGTH = 7
const FIRST_LANE_ROW = 2

/** Any day does. Only the difference between two counts. */
const EPOCH = '1970-01-01'

const findDayAt = ({ x, y }: { x: number; y: number }) => {
    const day = document
        .elementsFromPoint(x, y)
        .map((element) => element.getAttribute('data-day'))
        .find((found) => found !== null)
    return day === undefined || day === null ? null : countDaysBetweenDateOnly(EPOCH, day)
}

/** The rows of a view on the days of a month. Weeks with more rows than there is room for open on a press. */
export const DatabaseCalendar: FC<DatabaseCalendarProps> = ({
    label,
    rows,
    dates,
    properties,
    isReadOnly,
    openedRowId,
    getRowHref,
    listRowActions,
    findColor,
    onRowCreate,
}) => {
    const { today, weekStartsOn } = useMemoCalendar()
    const [month, setMonth] = useState(today)
    const [openWeeks, setOpenWeeks] = useState<readonly string[]>([])

    const locale = useLocale()
    const t = useTranslations('memo')
    const { startDrag, moveRow, preview, draggedId, handleClickCapture } = useBarDrag(dates, findDayAt)
    const listBarActions = useBarActions(moveRow)

    const canMove = !isReadOnly && canMoveBars(dates)
    const bars = rows.flatMap((page) => readRowBar(page, dates) ?? [])
    const undated = rows.filter((page) => readRowBar(page, dates) === null)
    const weeks = listMonthWeeks(month, weekStartsOn)
    const title = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(fromDateOnly(month))
    const listDays = (week: string) => Array.from({ length: DAYS_OF_WEEK }, (_, index) => addDaysToDateOnly(week, index))
    const formatWeekday = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    const formatDay = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })

    const renderBar = (bar: PlacedBar) => (
        <RowBarLink
            key={bar.page.id}
            page={bar.page}
            href={getRowHref(bar.page.id)}
            properties={properties}
            color={findColor(bar.page)}
            isOpened={bar.page.id === openedRowId}
            isDragged={bar.page.id === draggedId}
            isStart={bar.isStart}
            isEnd={bar.isEnd}
            onDragStart={canMove ? (event, kind) => startDrag(event, bar.page, kind) : null}
            onClickCapture={handleClickCapture}
            actions={listBarActions(bar.page, listRowActions(bar.page), canMove)}
            style={{ gridColumn: `${bar.start + 1} / span ${bar.span}`, gridRow: bar.lane + FIRST_LANE_ROW }}
            className={cn(bar.isStart && 'ms-1', bar.isEnd && 'me-1')}
        />
    )

    const renderWeek = (week: string) => {
        const placed = placeBars(bars.map(preview), week, DAYS_OF_WEEK)
        const isOpen = openWeeks.includes(week)
        const isShown = ({ lane }: PlacedBar) => isOpen || lane < LANES
        const hidden = placed.filter((bar) => !isShown(bar))
        const laneCount = Math.max(1, ...placed.filter(isShown).map(({ lane }) => lane + 1))
        const lastRow = laneCount + FIRST_LANE_ROW

        return (
            <div
                key={week}
                role='row'
                className='relative grid min-h-28 flex-1 grid-cols-7 content-start gap-y-0.5 border-b border-border pb-1.5 md:min-h-32'>
                {listDays(week).map((day, column) => {
                    const isOutside = day.slice(0, MONTH_LENGTH) !== month.slice(0, MONTH_LENGTH)
                    const dayBars = placed.filter(({ start, span }) => column >= start && column < start + span)
                    return (
                        <div
                            key={day}
                            role='gridcell'
                            data-day={day}
                            aria-label={`${formatDay.format(fromDateOnly(day))}, ${t('database.rowCount', { count: dayBars.length })}`}
                            style={{ insetInlineStart: `${(column / DAYS_OF_WEEK) * 100}%`, width: `${100 / DAYS_OF_WEEK}%` }}
                            className={cn(
                                'group/day absolute inset-y-0 flex items-start justify-between border-e border-border p-1 last:border-e-0',
                                isOutside && 'bg-muted/40',
                            )}>
                            <span
                                className={cn(
                                    'flex h-5 min-w-5 items-center justify-center px-1 font-mono text-2xs tabular-nums',
                                    isOutside && 'text-muted-foreground',
                                    day === today && 'bg-foreground text-background',
                                )}>
                                {Number(day.slice(-2))}
                            </span>
                            {onRowCreate === null ? null : (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label={t('database.addRowOn', { day: formatDay.format(fromDateOnly(day)) })}
                                    onClick={() => onRowCreate(day)}
                                    className='size-5 opacity-0 group-hover/day:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-60'>
                                    <Plus aria-hidden='true' />
                                </Button>
                            )}
                        </div>
                    )
                })}
                <span aria-hidden='true' className='pointer-events-none col-span-7 row-start-1 h-7' />
                {placed.filter(isShown).map(renderBar)}
                {hidden.length === 0
                    ? null
                    : listDays(week).map((day, column) => {
                          const count = hidden.filter(({ start, span }) => column >= start && column < start + span).length
                          if (count === 0) return null
                          return (
                              <button
                                  key={day}
                                  type='button'
                                  onClick={() => setOpenWeeks([...openWeeks, week])}
                                  style={{ gridColumn: column + 1, gridRow: lastRow }}
                                  className='relative mx-1 h-5 truncate px-1.5 text-start text-2xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                                  {t('database.moreOnDay', { count })}
                              </button>
                          )
                      })}
            </div>
        )
    }

    return (
        <div className='flex min-w-0 flex-1 shrink-0 flex-col'>
            <PeriodBar
                title={title}
                undated={undated}
                getRowHref={getRowHref}
                onMove={(step) => setMonth(addMonthsToDateOnly(`${month.slice(0, MONTH_LENGTH)}-01`, step))}
                onToday={() => setMonth(today)}
            />
            <div role='grid' aria-label={`${label}, ${title}`} className='flex flex-1 flex-col'>
                <div
                    role='row'
                    className='grid h-7 shrink-0 grid-cols-7 border-b border-border bg-muted/35 md:sticky md:top-0 md:z-10 md:bg-background'>
                    {listDays(weeks[0] ?? today).map((day) => (
                        <span
                            key={day}
                            role='columnheader'
                            className='flex items-center justify-center border-e border-border text-2xs font-medium text-muted-foreground last:border-e-0'>
                            {formatWeekday.format(fromDateOnly(day))}
                        </span>
                    ))}
                </div>
                {weeks.map(renderWeek)}
            </div>
        </div>
    )
}
