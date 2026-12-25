'use client'

import { AnimatePresence, motion, type Variants } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import type { TripDayDetail, TripScheduleKind } from '@entities/trip/trip/trip.type'
import { toScheduleKindMap } from '@features/trip/schedule-kind/schedule-kind.constant'
import { DayMemoField } from '@features/trip/trip-viewer/day-memo-field'
import { ScheduleRow } from '@features/trip/trip-viewer/schedule-row'
import type { DayMemo } from '@features/trip/trip-viewer/use-day-memo'
import { formatDayNumber } from '@shared/trip/lib/format-trip-date'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'
import { EmptyState } from '@shared/ui/empty-state'
import { ExternalAnchor } from '@shared/ui/external-anchor'

const SCHEDULE_STAGGER = 0.03

const TIMELINE_VARIANTS: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: SCHEDULE_STAGGER } },
}

export type DayPanelProps = {
    day: TripDayDetail
    scheduleKinds: readonly TripScheduleKind[]
    dayIndex: number
    panelId: string
    checkedItemIds: readonly string[]
    isHideCompleted: boolean
    isCheckable: boolean
    memo?: DayMemo
    onToggleItem?: (itemId: string, checked: boolean) => void
    onMemoChange?: (content: string) => void
}

export const DayPanel: FC<DayPanelProps> = ({
    day,
    scheduleKinds,
    dayIndex,
    panelId,
    checkedItemIds,
    isHideCompleted,
    isCheckable,
    memo,
    onToggleItem,
    onMemoChange,
}) => {
    const t = useTranslations('tripViewer')
    const tCommon = useTranslations('common')
    const kindById = toScheduleKindMap(scheduleKinds)
    const checkedIds = new Set(checkedItemIds)
    const visibleItems = isHideCompleted ? day.scheduleItems.filter((item) => !checkedIds.has(item.id)) : day.scheduleItems

    return (
        <article id={panelId} className='flex min-w-0 flex-col wrap-anywhere'>
            <header className='flex items-start gap-3 border-b border-border bg-card px-3 py-4'>
                <Typography asChild variant='metric' className='shrink-0 font-mono text-muted-foreground'>
                    <span>{formatDayNumber(dayIndex)}</span>
                </Typography>
                <div className='flex min-w-0 flex-col gap-1'>
                    <Typography variant='h1' asChild>
                        <h2>{day.title}</h2>
                    </Typography>
                    {day.subtitle && <p className='text-xs text-muted-foreground'>{day.subtitle}</p>}
                    {day.overview && <p className='mt-2 max-w-prose text-sm leading-relaxed'>{day.overview}</p>}
                    {(day.planHeadline || day.planNote) && (
                        <p className='max-w-prose text-sm leading-relaxed text-muted-foreground'>
                            {day.planHeadline && <strong className='font-medium text-foreground'>{day.planHeadline}</strong>}
                            {day.planHeadline && day.planNote && ' '}
                            {day.planNote}
                        </p>
                    )}
                </div>
            </header>
            {visibleItems.length > 0 && (
                <motion.ol className='flex flex-col' variants={TIMELINE_VARIANTS} initial='hidden' animate='visible'>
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
                <EmptyState size='section' title={t('emptyDayTitle')} description={t('emptyDayDescription')} className='border-b border-border' />
            )}
            {(day.closingHeadline || day.closingNote) && (
                <p className='border-b border-border bg-card p-3 text-sm leading-relaxed text-muted-foreground'>
                    {day.closingHeadline && <strong className='font-medium text-foreground'>{day.closingHeadline}</strong>}
                    {day.closingHeadline && day.closingNote && ' '}
                    {day.closingNote}
                </p>
            )}
            {day.notes.length > 0 && (
                <ul className='flex list-disc flex-col gap-2 border-b border-border bg-card p-3 ps-8 text-sm leading-relaxed'>
                    {day.notes.map(({ id, leading, linkLabel, linkUrl, trailing }) => (
                        <li key={id}>
                            {leading}
                            {leading && linkUrl && linkLabel && ' '}
                            {linkUrl &&
                                linkLabel &&
                                (isSafeLinkUrl(linkUrl) ? (
                                    <ExternalAnchor
                                        href={linkUrl}
                                        newTabHint={tCommon('newTab')}
                                        className='underline underline-offset-4 [&_svg]:ms-0.5 [&_svg]:inline [&_svg]:size-3'>
                                        {linkLabel}
                                    </ExternalAnchor>
                                ) : (
                                    linkLabel
                                ))}
                            {trailing}
                        </li>
                    ))}
                </ul>
            )}
            {isCheckable && memo && <DayMemoField memo={memo} onChange={onMemoChange} />}
        </article>
    )
}
