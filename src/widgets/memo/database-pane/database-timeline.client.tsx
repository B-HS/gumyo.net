'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, Fragment, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, MemoScale, OptionColor } from '@entities/memo/database/database.schema'
import {
    canMoveBars,
    type DateSource,
    getTimelineScale,
    listPeriodStarts,
    type PeriodLine,
    readRowBar,
    TIMELINE_SCALES,
} from '@entities/memo/database/row-bars'
import { isTooSoon } from '@entities/memo/database/row-dependencies'
import type { RowGroup } from '@entities/memo/database/row-group'
import { addMonthsToDateOnly, findFirstDay } from '@entities/memo/database/row-period'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useBarActions } from '@features/memo/database-view/use-bar-actions'
import { useBarDrag } from '@features/memo/database-view/use-bar-drag'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { addDaysToDateOnly, countDaysBetweenDateOnly, formatDateOnly, formatDateOnlyRange, fromDateOnly } from '@shared/lib/date-only'
import { DependencyArrows } from '@widgets/memo/database-pane/dependency-arrows'
import { PeriodBar } from '@widgets/memo/database-pane/period-bar'
import { RowBarLink } from '@widgets/memo/database-pane/row-bar-link'

type DatabaseTimelineProps = {
    label: string
    rows: readonly MemoPage[]
    groups: readonly RowGroup[] | null
    renderGroupHead: (group: RowGroup) => { head: ReactNode; isOpen: boolean }
    dates: DateSource
    scale: MemoScale | undefined
    /** Whether the titles stand in a column of their own at the front. */
    hasTitles: boolean
    properties: readonly MemoProperty[]
    isReadOnly: boolean
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
    /** The ids of the rows that have to be done before a row. `null` when the rows do not wait for each other. */
    readBlockers: ((row: MemoPage) => readonly string[]) | null
}

const VIEWPORT_SELECTOR = '[data-slot=virtual-scroll-viewport]'
/** The part of the time that lies before the day in the middle. */
const PAST_SHARE = 0.25
const DAY_LABEL_MIN_WIDTH = 24
/** From here on a bar holds its own words. */
const ROOMY_WIDTH = 160
const PARENT_LINE = { day: 'month', week: 'month', month: 'year', year: 'year' } as const satisfies Record<PeriodLine, PeriodLine>

/** The rows of a view as bars along the time. */
export const DatabaseTimeline: FC<DatabaseTimelineProps> = ({
    label,
    rows,
    groups,
    renderGroupHead,
    dates,
    scale,
    hasTitles,
    properties,
    isReadOnly,
    openedRowId,
    getRowHref,
    listRowActions,
    findColor,
    readBlockers,
}) => {
    const { today, weekStartsOn } = useMemoCalendar()
    const trackRef = useRef<HTMLDivElement>(null)
    const [center, setCenter] = useState(today)

    const locale = useLocale()
    const t = useTranslations('memo')
    const getName = usePageName()

    const { dayWidth, months, line } = TIMELINE_SCALES[getTimelineScale(scale)]
    const firstDay = findFirstDay(addMonthsToDateOnly(center, -Math.round(months * PAST_SHARE)), 'month', weekStartsOn)
    const length = countDaysBetweenDateOnly(firstDay, addMonthsToDateOnly(firstDay, months))
    const width = length * dayWidth
    const getOffset = (day: string) => countDaysBetweenDateOnly(firstDay, day) * dayWidth

    const findDayAt = ({ x }: { x: number }) => {
        const left = trackRef.current?.getBoundingClientRect().left
        return left === undefined ? null : Math.floor((x - left) / dayWidth)
    }
    const { startDrag, moveRow, preview, draggedId, handleClickCapture } = useBarDrag(dates, findDayAt)
    const listBarActions = useBarActions(moveRow)

    const canMove = !isReadOnly && canMoveBars(dates)
    const undated = rows.filter((page) => readRowBar(page, dates) === null)
    const lines = listPeriodStarts(firstDay, length, line, weekStartsOn)
    const parents = listPeriodStarts(firstDay, length, PARENT_LINE[line], weekStartsOn)

    const getParentEnd = (index: number) => {
        const next = parents[index + 1]
        return next === undefined ? width : getOffset(next)
    }
    const formatParent = (day: string) =>
        new Intl.DateTimeFormat(locale, PARENT_LINE[line] === 'year' ? { year: 'numeric' } : { year: 'numeric', month: 'long' }).format(
            fromDateOnly(day),
        )
    const formatLine = (day: string) => {
        if (line === 'day' || line === 'week') return `${Number(day.slice(-2))}`
        return line === 'month' ? new Intl.DateTimeFormat(locale, { month: 'short' }).format(fromDateOnly(day)) : null
    }

    const isInside = (day: string) => day >= firstDay && day < addDaysToDateOnly(firstDay, length)

    const renderBar = (page: MemoPage) => {
        const stored = readRowBar(page, dates)
        if (stored === null) return null
        const bar = preview(stored)
        const isBefore = bar.to < firstDay
        if (isBefore || (!isInside(bar.from) && bar.from > firstDay)) {
            const day = isBefore ? bar.to : bar.from
            const Icon = isBefore ? ChevronLeft : ChevronRight
            return (
                <button
                    type='button'
                    aria-label={t('database.goToDay', { day: formatDateOnly(day) })}
                    onClick={() => setCenter(day)}
                    className={cn(
                        'absolute top-1.5 flex h-6 items-center gap-1 px-1.5 font-mono text-2xs text-muted-foreground tabular-nums outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring',
                        isBefore ? 'start-0' : 'end-0 flex-row-reverse',
                    )}>
                    <Icon aria-hidden='true' className='size-3' />
                    {formatDateOnly(day)}
                </button>
            )
        }
        const start = Math.max(0, getOffset(bar.from))
        const end = Math.min(width, getOffset(bar.to) + dayWidth)
        return (
            <RowBarLink
                page={page}
                href={getRowHref(page.id)}
                properties={properties}
                color={findColor(page)}
                isOpened={page.id === openedRowId}
                isDragged={page.id === draggedId}
                isBeside={end - start < ROOMY_WIDTH}
                isStart={isInside(bar.from)}
                isEnd={isInside(bar.to)}
                onDragStart={canMove ? (event, kind) => startDrag(event, page, kind) : null}
                onClickCapture={handleClickCapture}
                actions={listBarActions(page, listRowActions(page), canMove)}
                style={{ insetInlineStart: start, width: end - start }}
                className='absolute top-1.5'
            />
        )
    }

    /** The first line of every row that is drawn. The heads of groups are as high as rows. */
    const shownIds =
        groups === null
            ? rows.map(({ id }) => id)
            : groups.flatMap((group) => [null, ...(renderGroupHead(group).isOpen ? group.rows.map(({ id }) => id) : [])])
    const findBar = (page: MemoPage | undefined) => {
        const stored = page === undefined ? null : readRowBar(page, dates)
        return stored === null ? null : preview(stored)
    }

    const renderArrows = (page: MemoPage) => {
        const bar = readBlockers === null ? null : findBar(page)
        if (readBlockers === null || bar === null || !isInside(bar.from)) return null
        const sources = readBlockers(page).flatMap((id) => {
            const blocker = findBar(rows.find((other) => other.id === id))
            const at = shownIds.indexOf(id)
            if (blocker === null || at < 0 || !isInside(blocker.to)) return []
            return [{ id, end: getOffset(blocker.to) + dayWidth, line: at, isTooSoon: isTooSoon(bar, blocker) }]
        })
        return sources.length === 0 ? null : <DependencyArrows sources={sources} start={getOffset(bar.from)} line={shownIds.indexOf(page.id)} />
    }

    const renderRow = (page: MemoPage, key: string) => (
        <li key={key} className='flex h-9 border-b border-border'>
            {hasTitles ? (
                <span className='sticky start-0 z-20 flex w-32 shrink-0 items-center border-e border-border bg-background px-3 md:w-56 md:px-5'>
                    <MemoLink
                        href={getRowHref(page.id)}
                        className={cn(
                            'min-w-0 truncate text-xs leading-normal outline-none hover:underline focus-visible:underline',
                            page.title === '' && 'text-muted-foreground',
                        )}>
                        {getName(page)}
                    </MemoLink>
                </span>
            ) : null}
            <span className='relative block shrink-0' style={{ width }}>
                {renderArrows(page)}
                {renderBar(page)}
            </span>
        </li>
    )

    useEffect(() => {
        const viewport = trackRef.current?.closest(VIEWPORT_SELECTOR)
        const offset = countDaysBetweenDateOnly(firstDay, center) * dayWidth
        viewport?.scrollTo({ left: Math.max(0, offset - viewport.clientWidth * PAST_SHARE) })
    }, [center, dayWidth, firstDay])

    const titleSpace = hasTitles ? 'w-32 md:w-56' : 'w-0'

    return (
        <div className='flex w-max min-w-full flex-1 shrink-0 flex-col'>
            <PeriodBar
                title={formatDateOnlyRange({ startDate: firstDay, endDate: addDaysToDateOnly(firstDay, length - 1) })}
                undated={undated}
                getRowHref={getRowHref}
                onMove={(step) => setCenter(addMonthsToDateOnly(center, step * Math.max(1, Math.round(months / 2))))}
                onToday={() => setCenter(today)}
            />
            <div className='relative flex flex-1 flex-col'>
                <div aria-hidden='true' className='z-30 flex h-12 shrink-0 border-b border-border bg-background md:sticky md:top-0'>
                    <span className={cn('sticky start-0 z-10 shrink-0 bg-background', titleSpace, hasTitles && 'border-e border-border')} />
                    <span ref={trackRef} className='relative block shrink-0' style={{ width }}>
                        {parents.map((day, index) => (
                            <span
                                key={day}
                                style={{ insetInlineStart: getOffset(day), insetInlineEnd: width - getParentEnd(index) }}
                                className='absolute top-0 flex h-6'>
                                <span
                                    className={cn(
                                        'sticky flex h-6 items-center px-1.5 text-2xs font-medium whitespace-nowrap',
                                        hasTitles ? 'start-32 md:start-56' : 'start-0',
                                    )}>
                                    {formatParent(day)}
                                </span>
                            </span>
                        ))}
                        {lines.map((day) => (
                            <span
                                key={day}
                                style={{ insetInlineStart: getOffset(day), minWidth: DAY_LABEL_MIN_WIDTH }}
                                className={cn(
                                    'absolute top-6 flex h-6 items-center px-1.5 font-mono text-2xs text-muted-foreground tabular-nums',
                                    line === 'day' && day === today && 'bg-foreground text-background',
                                )}>
                                {formatLine(day)}
                            </span>
                        ))}
                    </span>
                </div>
                <div aria-hidden='true' className='pointer-events-none absolute inset-y-0 top-12 z-0 flex w-full'>
                    <span className={cn('sticky start-0 z-10 shrink-0 bg-background', titleSpace, hasTitles && 'border-e border-border')} />
                    <span className='relative block shrink-0' style={{ width }}>
                        {lines.map((day) => (
                            <span key={day} style={{ insetInlineStart: getOffset(day) }} className='absolute inset-y-0 w-px bg-border/60' />
                        ))}
                        {isInside(today) ? (
                            <span style={{ insetInlineStart: getOffset(today) + dayWidth / 2 }} className='absolute inset-y-0 w-px bg-destructive' />
                        ) : null}
                    </span>
                </div>
                <ul aria-label={label} className='relative flex flex-col'>
                    {groups === null
                        ? rows.map((page) => renderRow(page, page.id))
                        : groups.map((group) => {
                              const { head, isOpen } = renderGroupHead(group)
                              return (
                                  <Fragment key={JSON.stringify(group.key)}>
                                      <li>{head}</li>
                                      {isOpen ? group.rows.map((page) => renderRow(page, `${JSON.stringify(group.key)}${page.id}`)) : null}
                                  </Fragment>
                              )
                          })}
                </ul>
            </div>
        </div>
    )
}
