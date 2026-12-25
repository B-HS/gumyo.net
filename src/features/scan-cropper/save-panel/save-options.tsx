'use client'

import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { FieldGroup } from '@sharpening/core/components/field'
import { EXPORT_FORMAT_OPTIONS } from '@shared/scan-cropper/constants/scanner'
import { FormField } from '@shared/ui/form-field'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { GroupField } from '@features/scan-cropper/save-panel/group-field'
import type { ResolutionPreset, SaveSettings } from '@features/scan-cropper/save-panel/use-save-settings'

type SaveOptionsProps = {
    settings: SaveSettings
    isDisabled: boolean
    onResolutionChange: (resolution: ResolutionPreset) => void
    onChange: (changes: Partial<SaveSettings>) => void
}

const RESOLUTION_OPTIONS = [
    { value: 'original', labelKey: 'resolution.original' },
    { value: '75', labelKey: 'resolution.75' },
    { value: '50', labelKey: 'resolution.50' },
    { value: '25', labelKey: 'resolution.25' },
] as const satisfies readonly { value: ResolutionPreset; labelKey: string }[]

const QUALITY_MIN = 40
const QUALITY_MAX = 100

export const SaveOptions: FC<SaveOptionsProps> = ({ settings, isDisabled, onResolutionChange, onChange }) => {
    const t = useTranslations()
    const fieldId = useId()
    const resolutionId = `${fieldId}-resolution`
    const formatId = `${fieldId}-format`
    const { format, qualityPercent, resolution, output } = settings

    return (
        <FieldGroup className='border-b border-border p-3.5'>
            <FormField
                label={t('save.resolution')}
                htmlFor={resolutionId}
                labelAside={output.customWidth.trim() === '' ? null : <span className='text-signal'>{t('save.customWidth')}</span>}>
                <SegmentedControl
                    aria-label={t('save.resolution')}
                    isFullWidth
                    options={RESOLUTION_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))}
                    value={resolution}
                    onChange={onResolutionChange}
                    disabled={isDisabled}
                />
            </FormField>
            <GroupField label={t('save.format')} labelId={formatId}>
                <SegmentedControl
                    aria-labelledby={formatId}
                    isFullWidth
                    options={EXPORT_FORMAT_OPTIONS}
                    value={format}
                    onChange={(nextFormat) => onChange({ format: nextFormat })}
                    disabled={isDisabled}
                />
            </GroupField>
            {format === 'jpeg' ? (
                <LabeledSlider
                    isFocusShownOnlyByKeyboard
                    label={t('save.quality')}
                    value={qualityPercent}
                    display={`${qualityPercent}%`}
                    min={QUALITY_MIN}
                    max={QUALITY_MAX}
                    step={1}
                    disabled={isDisabled}
                    onChange={(nextQuality) => onChange({ qualityPercent: nextQuality })}
                />
            ) : null}
        </FieldGroup>
    )
}
