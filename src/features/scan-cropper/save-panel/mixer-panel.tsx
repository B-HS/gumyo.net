'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FieldDescription, FieldGroup } from '@sharpening/core/components/field'
import type { ColorMixerAdjustments, ColorMixerRange, ColorMixerValue } from '@shared/scan-cropper/lib/color-adjustments'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { formatSigned } from '@features/scan-cropper/save-panel/adjustment-controls'
import { ColorRangeGroup } from '@features/scan-cropper/save-panel/color-range-group'

export type MixerPanelProps = {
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

const VALUE_OPTIONS = [
    { value: 'hue', labelKey: 'adjust.mixer.hue' },
    { value: 'saturation', labelKey: 'adjust.mixer.saturation' },
    { value: 'luminance', labelKey: 'adjust.mixer.luminance' },
] as const

const VALUE_MIN = -100
const VALUE_MAX = 100
const VALUE_STEP = 1

export const MixerPanel: FC<MixerPanelProps> = ({ mixer, range, onRangeChange, onChange }) => {
    const t = useTranslations()
    const activeValue = mixer[range]

    return (
        <FieldGroup>
            <ColorRangeGroup
                label={t('adjust.mixer.rangeLabel')}
                columns={4}
                options={RANGE_OPTIONS.map(({ value, labelKey, color }) => ({ value, label: t(labelKey), color }))}
                value={range}
                onChange={onRangeChange}
            />
            {VALUE_OPTIONS.map((option) => (
                <LabeledSlider
                    isFocusShownOnlyByKeyboard
                    key={option.value}
                    label={t(option.labelKey)}
                    value={activeValue[option.value]}
                    display={formatSigned(activeValue[option.value])}
                    min={VALUE_MIN}
                    max={VALUE_MAX}
                    step={VALUE_STEP}
                    hasRangeFill={false}
                    onChange={(value) => onChange(range, option.value, value)}
                />
            ))}
            <FieldDescription>{t('adjust.mixer.hint')}</FieldDescription>
        </FieldGroup>
    )
}
