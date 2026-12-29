'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { canMoveBars, type DateSource, readRowBar } from '@entities/memo/database/row-bars'
import { addMonthsToDateOnly } from '@entities/memo/database/row-period'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { findDayAt } from '@features/memo/database-view/find-day-at'
import { MonthGrid } from '@features/memo/database-view/month-grid'
import { useBarActions } from '@features/memo/database-view/use-bar-actions'
import { useBarDrag } from '@features/memo/database-view/use-bar-drag'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { fromDateOnly } from '@shared/lib/date-only'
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

const MONTH_LENGTH = 7

/** The rows of a view on the days of a month. */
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
    const { today } = useMemoCalendar()
    const [month, setMonth] = useState(today)

    const locale = useLocale()
    const t = useTranslations('memo')
    const { startDrag, moveRow, preview, draggedId, handleClickCapture } = useBarDrag(dates, findDayAt)
    const listBarActions = useBarActions(moveRow)

    const canMove = !isReadOnly && canMoveBars(dates)
    const bars = rows.flatMap((page) => readRowBar(page, dates) ?? [])
    const undated = rows.filter((page) => readRowBar(page, dates) === null)
    const title = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(fromDateOnly(month))

    return (
        <div className='flex min-w-0 flex-1 shrink-0 flex-col'>
            <PeriodBar
                title={title}
                undated={undated}
                getRowHref={getRowHref}
                onMove={(step) => setMonth(addMonthsToDateOnly(`${month.slice(0, MONTH_LENGTH)}-01`, step))}
                onToday={() => setMonth(today)}
            />
            <MonthGrid
                label={`${label}, ${title}`}
                month={month}
                today={today}
                bars={bars.map(preview)}
                describeCount={(count) => t('database.rowCount', { count })}
                addLabel={(day) => t('database.addRowOn', { day })}
                onAdd={onRowCreate}
                renderBar={(bar, place) => (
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
                        {...place}
                    />
                )}
            />
        </div>
    )
}
