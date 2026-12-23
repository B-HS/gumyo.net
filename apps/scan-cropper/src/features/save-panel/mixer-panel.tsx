'use client'

import type { FC } from 'react'
import type { ColorMixerAdjustments, ColorMixerRange, ColorMixerValue } from '@shared/lib/color-adjustments'
import { useI18n } from '@shared/i18n/use-i18n'
import { cn } from '@shared/lib/utils'
import { AdjustmentSlider } from '@features/save-panel/adjustment-slider'

type MixerPanelProps = {
    mixer: ColorMixerAdjustments
    range: ColorMixerRange
    onRangeChange: (range: ColorMixerRange) => void
    onChange: (range: ColorMixerRange, key: keyof ColorMixerValue, value: number) => void
}

const RANGE_OPTIONS = [
    { value: 'red', labelKey: 'adjust.mixer.range.red', color: '#d93a3f' },
    { value: 'orange', labelKey: 'adjust.mixer.range.orange', color: '#e07b2e' },
    { value: 'yellow', labelKey: 'adjust.mixer.range.yellow', color: '#c9a825' },
    { value: 'green', labelKey: 'adjust.mixer.range.green', color: '#4b9a54' },
    { value: 'aqua', labelKey: 'adjust.mixer.range.aqua', color: '#39a3a0' },
    { value: 'blue', labelKey: 'adjust.mixer.range.blue', color: '#3f6fd1' },
    { value: 'purple', labelKey: 'adjust.mixer.range.purple', color: '#7a5bc4' },
    { value: 'magenta', labelKey: 'adjust.mixer.range.magenta', color: '#c050a8' },
] as const

const SLIDER_OPTIONS = [
    { value: 'hue', labelKey: 'adjust.mixer.hue', min: -100, max: 100, step: 1 },
    { value: 'saturation', labelKey: 'adjust.mixer.saturation', min: -100, max: 100, step: 1 },
    { value: 'luminance', labelKey: 'adjust.mixer.luminance', min: -100, max: 100, step: 1 },
] as const

const formatMixerValue = (value: number) => `${value > 0 ? '+' : ''}${Math.round(value)}`

export const MixerPanel: FC<MixerPanelProps> = ({ mixer, range, onRangeChange, onChange }) => {
    const { t } = useI18n()
    const activeValue = mixer[range]

    return (
        <div className='space-y-3'>
            <div
                role='group'
                aria-label={t('adjust.mixer.rangeLabel')}
                className='grid grid-cols-4 gap-px overflow-hidden rounded-[2px] border border-border bg-border'>
                {RANGE_OPTIONS.map((option) => (
                    <button
                        key={option.value}
                        type='button'
                        aria-pressed={range === option.value}
                        onClick={() => onRangeChange(option.value)}
                        className={cn(
                            'flex h-7 items-center justify-center gap-1 text-[8px] font-medium tracking-[0.02em] uppercase transition-colors',
                            range === option.value
                                ? 'bg-foreground text-background'
                                : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}>
                        <span className='size-1.5 rounded-full' style={{ backgroundColor: option.color }} />
                        {t(option.labelKey)}
                    </button>
                ))}
            </div>

            <div className='space-y-3'>
                {SLIDER_OPTIONS.map((option) => (
                    <AdjustmentSlider
                        key={option.value}
                        label={t(option.labelKey)}
                        value={activeValue[option.value]}
                        min={option.min}
                        max={option.max}
                        step={option.step}
                        display={formatMixerValue(activeValue[option.value])}
                        onChange={(value) => onChange(range, option.value, value)}
                    />
                ))}
            </div>

            <p className='text-[9px] leading-3 text-muted-foreground'>{t('adjust.mixer.hint')}</p>
        </div>
    )
}
