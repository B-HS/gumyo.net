'use client'

import { Empty } from '@sharpening/core/components/empty'
import { Textarea } from '@sharpening/core/components/textarea'
import { CalendarOffIcon } from 'lucide-react'
import { AnimatePresence, motion, type Variants } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripDayDetail, TripScheduleKind } from '@/entities/trip/trip.type'
import { ScheduleRow } from '@/features/trip-viewer/schedule-row'
import { formatDayNumber } from '@/features/trip-viewer/trip-viewer-format'
import { toScheduleKindMap } from '@/features/trip-viewer/trip-viewer-kind'

const SCHEDULE_STAGGER = 0.03
const MEMO_ROWS = 3

const TIMELINE_VARIANTS: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: SCHEDULE_STAGGER } },
}

type DayPanelProps = {
    day: TripDayDetail
    scheduleKinds: readonly TripScheduleKind[]
    dayIndex: number
    panelId: string
    checkedItemIds: readonly string[]
    isHideCompleted: boolean
    isCheckable: boolean
    memo?: string
    memoStateLabel?: string
    onToggleItem?: (itemId: string, checked: boolean) => void
    onMemoChange?: (value: string) => void
}

export const DayPanel: FC<DayPanelProps> = ({
    day,
    scheduleKinds,
    dayIndex,
    panelId,
    checkedItemIds,
    isHideCompleted,
    isCheckable,
    memo = '',
    memoStateLabel = '',
    onToggleItem,
    onMemoChange,
}) => {
    const t = useTranslations('tripViewer')
    const kindById = toScheduleKindMap(scheduleKinds)
    const checkedIds = new Set(checkedItemIds)
    const visibleItems = isHideCompleted ? day.scheduleItems.filter((item) => !checkedIds.has(item.id)) : day.scheduleItems
    const memoId = `day-memo-${day.id}`

    return (
        <article id={panelId} className='flex flex-col gap-px bg-seam'>
            <header className='flex items-start gap-3 bg-card px-3 py-4'>
                <span className='shrink-0 font-mono text-2xl leading-none font-medium tracking-tighter text-muted-foreground'>
                    {formatDayNumber(dayIndex)}
                </span>
                <div className='flex min-w-0 flex-col gap-1'>
                    <h2 className='text-lg leading-snug font-semibold tracking-tight break-keep'>{day.title}</h2>
                    {day.subtitle && <p className='text-xs break-keep text-muted-foreground'>{day.subtitle}</p>}
                    {day.overview && <p className='mt-2 max-w-prose text-sm leading-relaxed break-keep'>{day.overview}</p>}
                    {(day.planHeadline || day.planNote) && (
                        <p className='max-w-prose text-sm leading-relaxed break-keep text-muted-foreground'>
                            {day.planHeadline && <strong className='font-medium text-foreground'>{day.planHeadline}</strong>}
                            {day.planHeadline && day.planNote && ' '}
                            {day.planNote}
                        </p>
                    )}
                </div>
            </header>
            {visibleItems.length > 0 && (
                <motion.ol className='flex flex-col gap-px bg-seam' variants={TIMELINE_VARIANTS} initial='hidden' animate='visible'>
                    <AnimatePresence initial={false}>
                        {visibleItems.map((item) => (
                            <ScheduleRow
                                key={item.id}
                                item={item}
                                kind={kindById.get(item.kindId)}
                                isCompleted={checkedIds.has(item.id)}
                                isCheckable={isCheckable}
                                onToggle={(checked) => onToggleItem?.(item.id, checked)}
                            />
                        ))}
                    </AnimatePresence>
                </motion.ol>
            )}
            {day.scheduleItems.length === 0 && day.notes.length === 0 && (
                <Empty icon={<CalendarOffIcon aria-hidden />} title={t('emptyDayTitle')} description={t('emptyDayDescription')} />
            )}
            {(day.closingHeadline || day.closingNote) && (
                <p className='bg-card p-3 text-sm leading-relaxed break-keep text-muted-foreground'>
                    {day.closingHeadline && <strong className='font-medium text-foreground'>{day.closingHeadline}</strong>}
                    {day.closingHeadline && day.closingNote && ' '}
                    {day.closingNote}
                </p>
            )}
            {day.notes.length > 0 && (
                <ul className='flex list-disc flex-col gap-2 bg-card p-3 ps-8 text-sm leading-relaxed'>
                    {day.notes.map((note) => (
                        <li key={note.id} className='break-keep'>
                            {note.leading}
                            {note.leading && note.linkUrl && ' '}
                            {note.linkUrl && note.linkLabel && (
                                <a className='underline' href={note.linkUrl} target='_blank' rel='noopener noreferrer'>
                                    {note.linkLabel}
                                </a>
                            )}
                            {note.trailing}
                        </li>
                    ))}
                </ul>
            )}
            {isCheckable && (
                <div className='flex flex-col gap-1.5 bg-card p-3'>
                    <label htmlFor={memoId} className='text-xs font-semibold'>
                        {t('dayMemo')}
                    </label>
                    <Textarea
                        id={memoId}
                        rows={MEMO_ROWS}
                        value={memo}
                        placeholder={t('dayMemoPlaceholder')}
                        onChange={(event) => onMemoChange?.(event.target.value)}
                    />
                    <small aria-live='polite' className='text-2xs text-muted-foreground'>
                        {memoStateLabel}
                    </small>
                </div>
            )}
        </article>
    )
}
