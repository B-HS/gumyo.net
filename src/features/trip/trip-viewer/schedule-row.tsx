'use client'

import { MapPin } from 'lucide-react'
import { motion, type Variants } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { Label } from '@sharpening/core/components/label'
import { cn } from '@sharpening/core/lib/cn'
import type { TripScheduleItem, TripScheduleKind } from '@entities/trip/trip/trip.type'
import { ScheduleKindMarker } from '@features/trip/schedule-kind/schedule-kind-marker'
import { buildMapUrl } from '@shared/trip/constants/trip'
import { MOTION_EASE_STANDARD, MOTION_FADE_DURATION } from '@shared/trip/lib/motion'
import { BarButton } from '@shared/ui/bar-button'

const ROW_OFFSET_Y = 8
const COMPLETED_OPACITY = 0.55
const FULL_OPACITY = 1

const ROW_TRANSITION = { duration: MOTION_FADE_DURATION, ease: MOTION_EASE_STANDARD } as const

const ROW_VARIANTS: Variants = {
    hidden: { opacity: 0, y: ROW_OFFSET_Y },
    visible: { opacity: 1, y: 0, transition: ROW_TRANSITION },
    exit: { opacity: 0, y: -ROW_OFFSET_Y, transition: ROW_TRANSITION },
}

const CONTENT_CLASS = 'block px-3 pt-1 pb-3 leading-normal sm:pt-2.5'

export type ScheduleRowProps = {
    item: TripScheduleItem
    kind?: TripScheduleKind
    isCompleted: boolean
    isCheckable: boolean
    onToggle?: (checked: boolean) => void
}

export const ScheduleRow: FC<ScheduleRowProps> = ({ item, kind, isCompleted, isCheckable, onToggle }) => {
    const t = useTranslations('tripViewer')
    const checkboxId = useId()
    const bufferLabel = item.bufferNote ?? kind?.bufferLabel
    const TitleTag = isCheckable ? 'strong' : 'h3'
    const content = (
        <>
            <TitleTag className='block text-sm leading-snug font-medium'>{item.title}</TitleTag>
            {item.note && <span className='mt-1 block text-xs font-normal text-muted-foreground'>{item.note}</span>}
            {(kind || bufferLabel) && (
                <span className='mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs font-normal text-muted-foreground'>
                    {kind && (
                        <>
                            <ScheduleKindMarker colorToken={kind.colorToken} />
                            <span>{kind.label}</span>
                        </>
                    )}
                    {bufferLabel && <span>{bufferLabel}</span>}
                </span>
            )}
        </>
    )

    return (
        <motion.li layout variants={ROW_VARIANTS} exit='exit' className='flex list-none items-stretch border-b border-border bg-card'>
            <div className='grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[7rem_auto_minmax(0,1fr)]'>
                <time
                    className={cn(
                        'col-start-2 px-3 pt-3 font-mono text-xs tabular-nums sm:col-start-1 sm:border-e sm:border-border sm:pb-3',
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
                <motion.div
                    className='col-start-2 min-w-0 sm:col-start-3'
                    animate={{ opacity: isCompleted ? COMPLETED_OPACITY : FULL_OPACITY }}
                    transition={ROW_TRANSITION}>
                    {isCheckable ? (
                        <Label htmlFor={checkboxId} className={cn(CONTENT_CLASS, 'cursor-pointer select-text', isCompleted && 'line-through')}>
                            {content}
                        </Label>
                    ) : (
                        <div className={CONTENT_CLASS}>{content}</div>
                    )}
                </motion.div>
            </div>
            {item.mapQuery && (
                <BarButton
                    label={t('openMap')}
                    aria-label={t('mapOpenAria', { title: item.title })}
                    icon={<MapPin />}
                    isCollapsible
                    linkComponent='a'
                    href={buildMapUrl(item.mapQuery)}
                    target='_blank'
                    rel='noopener noreferrer'
                />
            )}
        </motion.li>
    )
}
