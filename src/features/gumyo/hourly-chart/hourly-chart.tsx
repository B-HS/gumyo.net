'use client'

import { type FC, useState } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { createHourRange, type HourCount } from '@features/gumyo/hourly-chart/create-hour-range'
import { formatKstDateTime, toKstParts } from '@shared/lib/date'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { RowTable } from '@shared/ui/row-table'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { Section } from '@shared/ui/section'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type HourlyChartProps = {
    /** Hours that had requests. `count` includes `errorCount`. */
    rows: readonly HourCount[]
    /** Milliseconds, such as `dataUpdatedAt` of the query. */
    now: number
}

const TITLE = '시간별 요청'
const VIEW_OPTIONS = [
    { value: 'chart', label: '그래프' },
    { value: 'table', label: '표' },
] as const
const AXIS_STEPS = [2, 4, 10]
const DECIMAL_BASE = 10
const LABEL_INTERVAL = 6
const PERCENT = 100

type View = (typeof VIEW_OPTIONS)[number]['value']

const getAxisMax = (highest: number) => {
    const scale = DECIMAL_BASE ** Math.max(0, Math.ceil(Math.log10(Math.max(highest, 1))) - 1)
    return scale * (AXIS_STEPS.find((step) => step * scale >= highest) ?? DECIMAL_BASE)
}

const formatHour = (hour: string) => `${toKstParts(hour).hour}시`

const sumCounts = (hours: readonly HourCount[], key: 'count' | 'errorCount') => hours.reduce((total, hour) => total + hour[key], 0)

/** Requests of the last 24 hours as columns or as a table. The failed part stands on the baseline, so it compares across hours. */
export const HourlyChart: FC<HourlyChartProps> = ({ rows, now }) => {
    const [view, setView] = useState<View>('chart')

    const hours = createHourRange(rows, now)
    const total = sumCounts(hours, 'count')
    const failedTotal = sumCounts(hours, 'errorCount')
    const axisMax = getAxisMax(Math.max(...hours.map(({ count }) => count)))

    return (
        <Section
            title={TITLE}
            className='shrink-0'
            meta={
                <>
                    <CountText label='24시간' value={total} unit='건' />
                    <CountText label='실패' value={failedTotal} unit='건' />
                </>
            }
            end={
                <SegmentedControl
                    aria-label='보는 방식'
                    variant='flush'
                    options={VIEW_OPTIONS}
                    value={view}
                    onChange={setView}
                    className='border-s border-border'
                    itemClassName='min-w-12'
                />
            }>
            {view === 'chart' ? (
                <div className='flex h-60 flex-col gap-2 px-3.5 py-3'>
                    <ul aria-label='범례' className='flex shrink-0 gap-3.5 text-2xs leading-4 text-muted-foreground'>
                        <li className='flex items-center gap-1.5'>
                            <span aria-hidden='true' className='size-2 bg-muted-foreground' />
                            성공
                        </li>
                        <li className='flex items-center gap-1.5'>
                            <span aria-hidden='true' className='size-2 bg-destructive' />
                            실패
                        </li>
                    </ul>
                    <div
                        role='img'
                        aria-label={`최근 24시간 요청 ${formatCount(total)}건, 실패 ${formatCount(failedTotal)}건. 시간마다의 값은 표에 있습니다.`}
                        className='flex min-h-0 flex-1 gap-2 pt-2 font-mono text-2xs leading-4 text-muted-foreground tabular-nums'>
                        <div className='mb-5 flex shrink-0 flex-col justify-between text-end'>
                            {[axisMax, axisMax / 2, 0].map((tick) => (
                                <span key={tick} className='-my-2'>
                                    {formatCount(tick)}
                                </span>
                            ))}
                        </div>
                        <div className='relative flex min-w-0 flex-1'>
                            <div aria-hidden='true' className='absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between'>
                                <span className='h-px bg-border' />
                                <span className='h-px bg-border' />
                                <span className='h-px bg-border' />
                            </div>
                            {hours.map(({ hour, count, errorCount }, index) => (
                                <Tooltip key={hour}>
                                    <TooltipTrigger asChild>
                                        <div data-slot='hour-column' className='relative flex min-w-0 flex-1 flex-col hover:bg-muted/60'>
                                            <div className='flex min-h-0 flex-1 items-end justify-center px-px'>
                                                {count > 0 ? (
                                                    <div
                                                        className='flex min-h-0.5 w-full max-w-6 flex-col gap-0.5'
                                                        style={{ height: `${(count / axisMax) * PERCENT}%` }}>
                                                        {count > errorCount ? (
                                                            <span
                                                                className='min-h-px basis-0 rounded-t-xs bg-muted-foreground'
                                                                style={{ flexGrow: count - errorCount }}
                                                            />
                                                        ) : null}
                                                        {errorCount > 0 ? (
                                                            <span
                                                                className={cn(
                                                                    'min-h-0.5 basis-0 bg-destructive',
                                                                    count === errorCount && 'rounded-t-xs',
                                                                )}
                                                                style={{ flexGrow: errorCount }}
                                                            />
                                                        ) : null}
                                                    </div>
                                                ) : null}
                                            </div>
                                            <span className='h-5 shrink-0 pt-1 whitespace-nowrap'>
                                                {index % LABEL_INTERVAL === 0 ? formatHour(hour) : null}
                                            </span>
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {`${formatHour(hour)} · 요청 ${formatCount(count)}건 · 실패 ${formatCount(errorCount)}건`}
                                    </TooltipContent>
                                </Tooltip>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <ScrollFrame role='region' aria-label={`${TITLE} 표`} tabIndex={0} className='h-60'>
                    <RowTable aria-label={TITLE}>
                        <TableHeader>
                            <TableRow>
                                <TableHead>시각</TableHead>
                                <TableHead className='text-end'>요청</TableHead>
                                <TableHead className='text-end'>실패</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className='font-mono text-2xs tabular-nums'>
                            {hours.toReversed().map(({ hour, count, errorCount }) => (
                                <TableRow key={hour}>
                                    <TableCell>{formatKstDateTime(hour)}</TableCell>
                                    <TableCell className='text-end'>{formatCount(count)}</TableCell>
                                    <TableCell className='text-end'>{formatCount(errorCount)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </RowTable>
                </ScrollFrame>
            )}
        </Section>
    )
}
