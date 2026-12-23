'use client'

import { MapPinIcon } from 'lucide-react'
import { motion, type Variants } from 'motion/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripScheduleItem, TripScheduleKind } from '@/entities/trip/trip.type'
import { SCHEDULE_KIND_SWATCH_CLASS } from '@/features/trip-viewer/trip-viewer-kind'
import { buildMapUrl } from '@/shared/constant/trip'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { CellButton } from '@/shared/ui/cell-button'
import { Checkbox } from '@sharpening/core/components/checkbox'

const ROW_OFFSET_Y = 8
const COMPLETED_OPACITY = 0.55
const FULL_OPACITY = 1

const ROW_TRANSITION = { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD } as const

const ROW_VARIANTS: Variants = {
    hidden: { opacity: 0, y: ROW_OFFSET_Y },
    visible: { opacity: 1, y: 0, transition: ROW_TRANSITION },
    exit: { opacity: 0, y: -ROW_OFFSET_Y, transition: ROW_TRANSITION },
}

type ScheduleRowProps = {
    item: TripScheduleItem
    kind?: TripScheduleKind
    isCompleted: boolean
    isCheckable: boolean
    onToggle?: (checked: boolean) => void
}

export const ScheduleRow: FC<ScheduleRowProps> = ({ item, kind, isCompleted, isCheckable, onToggle }) => {
    const t = useTranslations('tripViewer')
    const checkboxId = `schedule-check-${item.id}`
    const bufferLabel = item.bufferNote ?? kind?.bufferLabel ?? null
    const content = (
        <motion.div animate={{ opacity: isCompleted ? COMPLETED_OPACITY : FULL_OPACITY }} transition={ROW_TRANSITION}>
            <strong className='block text-sm leading-snug font-medium break-keep'>{item.title}</strong>
            {item.note && <span className='mt-1 block text-xs break-keep text-muted-foreground'>{item.note}</span>}
            {(kind !== undefined || bufferLabel !== null) && (
                <span className='mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted-foreground'>
                    {kind !== undefined && (
                        <>
                            <span aria-hidden className={cn('size-2 shrink-0 rounded-xs', SCHEDULE_KIND_SWATCH_CLASS[kind.colorToken])} />
                            <span>{kind.label}</span>
                        </>
                    )}
                    {bufferLabel !== null && <span>{bufferLabel}</span>}
                </span>
            )}
        </motion.div>
    )

    return (
        <motion.li layout variants={ROW_VARIANTS} exit='exit' className='flex list-none items-stretch gap-px bg-seam'>
            <div className='grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] bg-card sm:grid-cols-[7rem_auto_minmax(0,1fr)]'>
                <time
                    className={cn(
                        'col-start-2 px-3 pt-3 font-mono text-xs tabular-nums sm:col-start-1 sm:border-e sm:border-seam sm:pb-3',
                        isCompleted && 'text-muted-foreground line-through',
                    )}>
                    {item.timeLabel}
                </time>
                {isCheckable && (
                    <Checkbox
                        id={checkboxId}
                        className='col-start-1 row-start-1 ms-3 mt-3 sm:col-start-2'
                        checked={isCompleted}
                        aria-label={t('scheduleDoneAria', { time: item.timeLabel, title: item.title })}
                        onCheckedChange={(checked) => onToggle?.(checked === true)}
                    />
                )}
                {isCheckable ? (
                    <label
                        htmlFor={checkboxId}
                        className={cn('col-start-2 min-w-0 cursor-pointer px-3 pt-1 pb-3 sm:col-start-3 sm:pt-2.5', isCompleted && 'line-through')}>
                        {content}
                    </label>
                ) : (
                    <div className='col-start-2 min-w-0 px-3 pt-1 pb-3 sm:col-start-3 sm:pt-2.5'>{content}</div>
                )}
            </div>
            {item.mapQuery && (
                <CellButton className='w-11 bg-card px-0 text-muted-foreground no-underline hover:text-foreground sm:w-20' asChild>
                    <a
                        href={buildMapUrl(item.mapQuery)}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label={t('mapOpenAria', { title: item.title })}>
                        <MapPinIcon aria-hidden />
                        <span className='max-sm:sr-only'>{t('openMap')}</span>
                    </a>
                </CellButton>
            )}
        </motion.li>
    )
}
