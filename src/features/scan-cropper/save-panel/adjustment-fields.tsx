'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FieldGroup } from '@sharpening/core/components/field'
import type { ColorAdjustments } from '@shared/scan-cropper/lib/color-adjustments'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { ADJUSTMENT_CONTROLS, formatAdjustmentValue, type AdjustmentControlTab } from '@features/scan-cropper/save-panel/adjustment-controls'

export type AdjustmentFieldsProps = {
    tab: AdjustmentControlTab
    adjustments: ColorAdjustments
    onChange: (key: keyof ColorAdjustments, value: number) => void
}

export const AdjustmentFields: FC<AdjustmentFieldsProps> = ({ tab, adjustments, onChange }) => {
    const t = useTranslations()

    return (
        <FieldGroup>
            {ADJUSTMENT_CONTROLS[tab].map(({ key, labelKey, min, max, step }) => (
                <LabeledSlider
                    isFocusShownOnlyByKeyboard
                    key={key}
                    label={t(labelKey)}
                    value={adjustments[key]}
                    display={formatAdjustmentValue(key, adjustments[key])}
                    min={min}
                    max={max}
                    step={step}
                    hasRangeFill={false}
                    onChange={(value) => onChange(key, value)}
                />
            ))}
        </FieldGroup>
    )
}
