'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect, useRef, type FC, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { Card, CardContent } from '@sharpening/core/components/card'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import { getSeriesLogo } from '@entities/iidx-rank/catalog/catalog-series'
import { NO_PLAY_LAMP, type Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { getSiteRoot } from '@shared/constants/site'
import { CHART_LAMP_WIDTH_PX, CHART_LONG_PRESS_MS, CHART_PRESS_MOVE_TOLERANCE_PX, type CheckerMode } from '@shared/iidx-rank/constants/checker'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'
import { CHART_CARD_BODY_CLASS_NAMES } from '@shared/iidx-rank/constants/display'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'

export type ChartCardProps = {
    chart: Chart
    record: ChartRecord | undefined
    mode: CheckerMode
    versionDisplay: DisplayPreferencesInput['versionDisplay']
    isRecordsPending: boolean
    pendingLamp: ChartRecord['lamp'] | null
    isSaving: boolean
    isDisabled: boolean
    onAdvanceLamp: (chart: Chart) => void
    onOpenDetails: (chart: Chart) => void
}

const HARD_MODE_LAMPS: readonly ChartRecord['lamp'][] = ['HARD', 'EX_HARD', 'FULL_COMBO']
const LOGO_SIZES = '(max-width: 1279px) 20vw, (max-width: 1535px) 17vw, 15vw'
const TEXT_CLASS_NAME = 'text-(length:--chart-card-text-mobile) leading-tight md:text-2xs'
const NAME_SEPARATOR = ' · '

/**
 * Card of one chart. A press moves the lamp to the next step. A long press, the context menu and Shift+Enter open the details.
 */
export const ChartCard: FC<ChartCardProps> = ({
    chart,
    record,
    mode,
    versionDisplay,
    isRecordsPending,
    pendingLamp,
    isSaving,
    isDisabled,
    onAdvanceLamp,
    onOpenDetails,
}) => {
    const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const pressOriginRef = useRef<{ x: number; y: number } | null>(null)
    const shouldSuppressClickRef = useRef(false)
    const t = useTranslations()

    const logo = versionDisplay === 'logo' ? getSeriesLogo(chart.version) : null
    const chartTitle = formatChartTitle(chart.title, chart.difficulty)
    const lamp = isSaving && pendingLamp ? pendingLamp : (record?.lamp ?? NO_PLAY_LAMP)
    const isLampVisible = !isRecordsPending && (mode === 'normal' || HARD_MODE_LAMPS.includes(lamp))
    const shownLamp = isLampVisible ? lamp : NO_PLAY_LAMP
    const difficultyName = t(`difficulty.${chart.difficulty}`)
    const lampName = t(`lamp.${lamp}`)

    const cancelPress = () => {
        if (pressTimerRef.current !== null) clearTimeout(pressTimerRef.current)
        pressTimerRef.current = null
        pressOriginRef.current = null
    }

    const openDetails = () => {
        if (isDisabled) return
        cancelPress()
        shouldSuppressClickRef.current = true
        onOpenDetails(chart)
    }

    const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        if (isDisabled || event.button !== 0) return
        cancelPress()
        shouldSuppressClickRef.current = false
        pressOriginRef.current = { x: event.clientX, y: event.clientY }
        pressTimerRef.current = setTimeout(openDetails, CHART_LONG_PRESS_MS)
    }

    const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
        const origin = pressOriginRef.current
        if (!origin || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= CHART_PRESS_MOVE_TOLERANCE_PX) return
        cancelPress()
        shouldSuppressClickRef.current = true
    }

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        const isSuppressed = shouldSuppressClickRef.current && event.detail > 0
        shouldSuppressClickRef.current = false
        if (!isSuppressed) onAdvanceLamp(chart)
    }

    const handleContextMenu = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault()
        openDetails()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== 'Enter' || !event.shiftKey) return
        event.preventDefault()
        onOpenDetails(chart)
    }

    useEffect(() => {
        if (isDisabled && pressTimerRef.current !== null) clearTimeout(pressTimerRef.current)
        return () => {
            if (pressTimerRef.current !== null) clearTimeout(pressTimerRef.current)
        }
    }, [isDisabled])

    return (
        <Card className='relative h-full min-w-0 overflow-hidden border-0 [-webkit-touch-callout:none]'>
            {logo ? (
                <Image
                    src={`${getSiteRoot('iidx-rank')}${logo}`}
                    alt=''
                    fill
                    sizes={LOGO_SIZES}
                    className='pointer-events-none object-contain'
                    style={{ opacity: 'var(--checker-logo-opacity)' }}
                />
            ) : null}
            <span
                aria-hidden='true'
                data-lamp={shownLamp}
                className='pointer-events-none absolute inset-y-0 left-0 z-10'
                style={{ width: CHART_LAMP_WIDTH_PX, background: shownLamp === NO_PLAY_LAMP ? undefined : LAMP_STATIC_BACKGROUNDS[shownLamp] }}
            />
            <CardContent className='relative h-full min-w-0 p-0'>
                <button
                    type='button'
                    disabled={isDisabled}
                    aria-busy={isSaving}
                    aria-keyshortcuts='Shift+Enter'
                    title={[chartTitle, difficultyName, chart.version, lampName, t('checker.cardHint')].join(NAME_SEPARATOR)}
                    aria-label={[chart.title, difficultyName, lampName, record?.scoreGrade].filter(Boolean).join(NAME_SEPARATOR)}
                    className={cn(
                        'relative flex w-full min-w-0 touch-pan-y flex-col justify-between gap-1 py-1.5 pr-1.5 pl-2 text-left outline-none select-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                        CHART_CARD_BODY_CLASS_NAMES[versionDisplay],
                    )}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={cancelPress}
                    onPointerCancel={cancelPress}
                    onPointerLeave={cancelPress}
                    onClick={handleClick}
                    onContextMenu={handleContextMenu}
                    onKeyDown={handleKeyDown}>
                    <span className={cn('line-clamp-2 min-w-0 font-medium break-words', TEXT_CLASS_NAME, versionDisplay === 'logo' && 'md:pr-8')}>
                        {chartTitle}
                    </span>
                    <span
                        className={cn(
                            'flex min-w-0 items-center justify-between gap-1 text-muted-foreground',
                            TEXT_CLASS_NAME,
                            logo && 'absolute right-1.5 bottom-1',
                        )}>
                        {logo ? null : <span className='min-w-0 flex-1 truncate'>{chart.version}</span>}
                        {isRecordsPending || isSaving ? <Skeleton className='h-3 w-8 shrink-0' /> : null}
                        {!isRecordsPending && !isSaving && record?.scoreGrade ? (
                            <span className='shrink-0 px-0.5 font-semibold text-foreground tabular-nums'>{record.scoreGrade}</span>
                        ) : null}
                    </span>
                </button>
            </CardContent>
        </Card>
    )
}
