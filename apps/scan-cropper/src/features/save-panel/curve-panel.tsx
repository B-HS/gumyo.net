'use client'

import type { FC } from 'react'
import {
    createParametricCurvePoints,
    type CurveAdjustments,
    type CurveChannel,
    type CurveMode,
    type CurvePoints,
    type ParametricAdjustments,
} from '@shared/lib/color-adjustments'
import { useI18n } from '@shared/i18n/use-i18n'
import { cn } from '@shared/lib/utils'
import { AdjustmentSlider } from '@features/save-panel/adjustment-slider'
import { CurveEditor } from '@features/save-panel/curve-editor'

type CurvePanelProps = {
    curves: CurveAdjustments
    channel: CurveChannel
    mode: CurveMode
    parametric: ParametricAdjustments
    onChannelChange: (channel: CurveChannel) => void
    onModeChange: (mode: CurveMode) => void
    onChange: (channel: CurveChannel, points: CurvePoints) => void
    onParametricChange: (key: keyof ParametricAdjustments, value: number) => void
}

const CHANNEL_OPTIONS = [
    { value: 'rgb', labelKey: 'adjust.curve.rgb', color: '#171717' },
    { value: 'red', labelKey: 'adjust.curve.red', color: '#d94848' },
    { value: 'green', labelKey: 'adjust.curve.green', color: '#3f9a5d' },
    { value: 'blue', labelKey: 'adjust.curve.blue', color: '#4b74d0' },
] as const

const MODE_OPTIONS = [
    { value: 'points', labelKey: 'adjust.curve.points' },
    { value: 'parametric', labelKey: 'adjust.curve.parametric' },
] as const

const PARAMETRIC_CONTROLS = [
    { key: 'highlights', labelKey: 'adjust.parametric.highlights' },
    { key: 'lights', labelKey: 'adjust.parametric.lights' },
    { key: 'darks', labelKey: 'adjust.parametric.darks' },
    { key: 'shadows', labelKey: 'adjust.parametric.shadows' },
] as const

const formatSigned = (value: number) => `${value > 0 ? '+' : ''}${Math.round(value)}`

export const CurvePanel: FC<CurvePanelProps> = ({
    curves,
    channel,
    mode,
    parametric,
    onChannelChange,
    onModeChange,
    onChange,
    onParametricChange,
}) => {
    const { t } = useI18n()
    const activeOption = CHANNEL_OPTIONS.find((option) => option.value === channel) ?? CHANNEL_OPTIONS[0]
    const channelLabel = t(activeOption.labelKey)

    return (
        <div className='space-y-2'>
            <div role='group' aria-label={t('adjust.curve.mode')} className='grid grid-cols-2 overflow-hidden rounded-[2px] border border-border'>
                {MODE_OPTIONS.map((option) => (
                    <button
                        key={option.value}
                        type='button'
                        aria-pressed={mode === option.value}
                        onClick={() => onModeChange(option.value)}
                        className={cn(
                            'h-7 border-r border-border text-[9px] font-medium tracking-[0.06em] uppercase transition-colors last:border-r-0',
                            mode === option.value ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}>
                        {t(option.labelKey)}
                    </button>
                ))}
            </div>

            {mode === 'points' ? (
                <>
                    <div
                        role='group'
                        aria-label={t('adjust.curve.channel')}
                        className='grid grid-cols-4 overflow-hidden rounded-[2px] border border-border'>
                        {CHANNEL_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                type='button'
                                aria-pressed={channel === option.value}
                                onClick={() => onChannelChange(option.value)}
                                className={cn(
                                    'flex h-7 items-center justify-center gap-1.5 border-r border-border text-[9px] font-medium tracking-[0.06em] uppercase transition-colors last:border-r-0',
                                    channel === option.value
                                        ? 'bg-foreground text-background'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                )}>
                                <span className='size-1.5 rounded-full' style={{ backgroundColor: option.color }} />
                                {t(option.labelKey)}
                            </button>
                        ))}
                    </div>

                    <CurveEditor
                        points={curves[channel]}
                        color={activeOption.color}
                        label={`${channelLabel} ${t('adjust.curve.graph')}`}
                        getPointLabel={(index) => `${channelLabel} ${t('adjust.curve.point', { index: index + 1 })}`}
                        onChange={(points) => onChange(channel, points)}
                    />

                    <p className='text-[9px] leading-3 text-muted-foreground'>{t('adjust.curve.hint')}</p>
                </>
            ) : (
                <>
                    <CurveEditor
                        points={createParametricCurvePoints(parametric)}
                        color='#171717'
                        label={`${t('adjust.curve.parametric')} ${t('adjust.curve.graph')}`}
                        getPointLabel={() => t('adjust.curve.parametric')}
                        onChange={() => undefined}
                        readOnly
                    />

                    <div className='space-y-3'>
                        {PARAMETRIC_CONTROLS.map((control) => (
                            <AdjustmentSlider
                                key={control.key}
                                label={t(control.labelKey)}
                                value={parametric[control.key]}
                                min={-100}
                                max={100}
                                step={1}
                                display={formatSigned(parametric[control.key])}
                                onChange={(value) => onParametricChange(control.key, value)}
                            />
                        ))}
                    </div>

                    <p className='text-[9px] leading-3 text-muted-foreground'>{t('adjust.curve.parametricHint')}</p>
                </>
            )}
        </div>
    )
}
