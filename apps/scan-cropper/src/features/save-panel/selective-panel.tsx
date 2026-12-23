'use client'

import type { FC } from 'react'
import type { SelectiveAdjustments, SelectiveMode, SelectiveRange, SelectiveValue } from '@shared/lib/color-adjustments'
import { useI18n } from '@shared/i18n/use-i18n'
import { cn } from '@shared/lib/utils'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { AdjustmentSlider } from '@features/save-panel/adjustment-slider'

type SelectivePanelProps = {
    selective: SelectiveAdjustments
    range: SelectiveRange
    mode: SelectiveMode
    onRangeChange: (range: SelectiveRange) => void
    onModeChange: (mode: SelectiveMode) => void
    onChange: (range: SelectiveRange, key: keyof SelectiveValue, value: number) => void
}

const RANGE_OPTIONS = [
    { value: 'reds', labelKey: 'adjust.selective.range.reds', color: '#d93a3f' },
    { value: 'yellows', labelKey: 'adjust.selective.range.yellows', color: '#c9a825' },
    { value: 'greens', labelKey: 'adjust.selective.range.greens', color: '#4b9a54' },
    { value: 'cyans', labelKey: 'adjust.selective.range.cyans', color: '#39a3a0' },
    { value: 'blues', labelKey: 'adjust.selective.range.blues', color: '#3f6fd1' },
    { value: 'magentas', labelKey: 'adjust.selective.range.magentas', color: '#c050a8' },
    { value: 'whites', labelKey: 'adjust.selective.range.whites', color: '#f2f0ea' },
    { value: 'neutrals', labelKey: 'adjust.selective.range.neutrals', color: '#8a8a8a' },
    { value: 'blacks', labelKey: 'adjust.selective.range.blacks', color: '#171717' },
] as const

const INK_OPTIONS = [
    { value: 'cyan', labelKey: 'adjust.selective.cyan' },
    { value: 'magenta', labelKey: 'adjust.selective.magenta' },
    { value: 'yellow', labelKey: 'adjust.selective.yellow' },
    { value: 'black', labelKey: 'adjust.selective.black' },
] as const

const formatSigned = (value: number) => `${value > 0 ? '+' : ''}${Math.round(value)}`

export const SelectivePanel: FC<SelectivePanelProps> = ({ selective, range, mode, onRangeChange, onModeChange, onChange }) => {
    const { t } = useI18n()
    const activeValue = selective[range]
    const modeOptions = [
        { value: 'relative' as const, label: t('adjust.selective.relative') },
        { value: 'absolute' as const, label: t('adjust.selective.absolute') },
    ]

    return (
        <div className='space-y-3'>
            <div>
                <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                    {t('adjust.selective.mode')}
                </span>
                <SegmentedControl options={modeOptions} value={mode} onChange={onModeChange} ariaLabel={t('adjust.selective.mode')} />
            </div>

            <div
                role='group'
                aria-label={t('adjust.selective.rangeLabel')}
                className='grid grid-cols-3 gap-px overflow-hidden rounded-[2px] border border-border bg-border'>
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
                        <span className='size-1.5 rounded-full ring-1 ring-border' style={{ backgroundColor: option.color }} />
                        {t(option.labelKey)}
                    </button>
                ))}
            </div>

            <div className='space-y-3'>
                {INK_OPTIONS.map((option) => (
                    <AdjustmentSlider
                        key={option.value}
                        label={t(option.labelKey)}
                        value={activeValue[option.value]}
                        min={-100}
                        max={100}
                        step={1}
                        display={formatSigned(activeValue[option.value])}
                        onChange={(value) => onChange(range, option.value, value)}
                    />
                ))}
            </div>

            <p className='text-[9px] leading-3 text-muted-foreground'>{t('adjust.selective.hint')}</p>
        </div>
    )
}
