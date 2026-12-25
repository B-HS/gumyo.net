'use client'

import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { FieldDescription, FieldGroup } from '@sharpening/core/components/field'
import type { SelectiveAdjustments, SelectiveMode, SelectiveRange, SelectiveValue } from '@shared/scan-cropper/lib/color-adjustments'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { formatSigned } from '@features/scan-cropper/save-panel/adjustment-controls'
import { ColorRangeGroup } from '@features/scan-cropper/save-panel/color-range-group'
import { GroupField } from '@features/scan-cropper/save-panel/group-field'

export type SelectivePanelProps = {
    selective: SelectiveAdjustments
    range: SelectiveRange
    mode: SelectiveMode
    onRangeChange: (range: SelectiveRange) => void
    onModeChange: (mode: SelectiveMode) => void
    onChange: (range: SelectiveRange, key: keyof SelectiveValue, value: number) => void
}

const MODE_OPTIONS = [
    { value: 'relative', labelKey: 'adjust.selective.relative' },
    { value: 'absolute', labelKey: 'adjust.selective.absolute' },
] as const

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

const VALUE_MIN = -100
const VALUE_MAX = 100
const VALUE_STEP = 1

export const SelectivePanel: FC<SelectivePanelProps> = ({ selective, range, mode, onRangeChange, onModeChange, onChange }) => {
    const t = useTranslations()
    const modeLabelId = useId()
    const activeValue = selective[range]

    return (
        <FieldGroup>
            <GroupField label={t('adjust.selective.mode')} labelId={modeLabelId}>
                <SegmentedControl
                    aria-labelledby={modeLabelId}
                    isFullWidth
                    options={MODE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                    value={mode}
                    onChange={onModeChange}
                />
            </GroupField>
            <ColorRangeGroup
                label={t('adjust.selective.rangeLabel')}
                columns={3}
                options={RANGE_OPTIONS.map(({ value, labelKey, color }) => ({ value, label: t(labelKey), color }))}
                value={range}
                onChange={onRangeChange}
            />
            {INK_OPTIONS.map((option) => (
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
            <FieldDescription>{t('adjust.selective.hint')}</FieldDescription>
        </FieldGroup>
    )
}
