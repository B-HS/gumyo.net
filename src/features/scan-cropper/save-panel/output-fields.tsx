'use client'

import { CaretsToAxisDashedHorizontal, CaretsToAxisDashedVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { FieldGroup } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { InputGroup, InputGroupAddon } from '@sharpening/core/components/input-group'
import { Toggle } from '@sharpening/core/components/toggle'
import { EXPORT_FORMAT_LABEL, type ExportFormat } from '@shared/scan-cropper/constants/scanner'
import type { ExportRotation } from '@shared/scan-cropper/lib/export-image'
import { FormField } from '@shared/ui/form-field'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { PixelSizeText } from '@features/scan-cropper/pixel-size-text/pixel-size-text'
import { MIN_EXPORT_WIDTH, type OutputSettings } from '@features/scan-cropper/save-panel/adjustment-controls'
import { GroupField } from '@features/scan-cropper/save-panel/group-field'

export type OutputFieldsProps = {
    settings: OutputSettings
    onChange: (changes: Partial<OutputSettings>) => void
    maxWidth: number | null
    defaultFileName: string
    format: ExportFormat
}

const ROTATIONS = [0, 90, 180, 270] as const satisfies readonly ExportRotation[]
const ROTATION_OPTIONS = ROTATIONS.map((degrees) => ({ value: `${degrees}` as const, label: `${degrees}°` }))

export const OutputFields: FC<OutputFieldsProps> = ({ settings, onChange, maxWidth, defaultFileName, format }) => {
    const t = useTranslations()
    const fieldId = useId()
    const widthId = `${fieldId}-width`
    const rotationId = `${fieldId}-rotation`
    const flipId = `${fieldId}-flip`
    const fileNameId = `${fieldId}-file-name`
    const isDisabled = maxWidth === null

    const handleRotationChange = (value: string) => {
        const rotation = ROTATIONS.find((degrees) => `${degrees}` === value)
        if (rotation !== undefined) onChange({ rotation })
    }

    return (
        <FieldGroup>
            <FormField
                label={t('save.customWidth')}
                htmlFor={widthId}
                hint={t.rich('save.customWidthHint', { max: maxWidth ?? 0, n: (width) => <PixelSizeText>{width}</PixelSizeText> })}>
                <InputGroup>
                    <Input
                        id={widthId}
                        type='number'
                        inputMode='numeric'
                        min={MIN_EXPORT_WIDTH}
                        max={maxWidth ?? undefined}
                        value={settings.customWidth}
                        onChange={(event) => onChange({ customWidth: event.target.value })}
                        placeholder={t('save.auto')}
                        disabled={isDisabled}
                        aria-describedby={`${widthId}-hint`}
                        className='font-mono tabular-nums'
                    />
                    <InputGroupAddon className='font-mono'>px</InputGroupAddon>
                </InputGroup>
            </FormField>
            <GroupField label={t('save.rotation')} labelId={rotationId}>
                <SegmentedControl
                    aria-labelledby={rotationId}
                    isFullWidth
                    options={ROTATION_OPTIONS}
                    value={`${settings.rotation}`}
                    onChange={handleRotationChange}
                    disabled={isDisabled}
                    itemClassName='font-mono tabular-nums'
                />
            </GroupField>
            <GroupField label={t('save.flip')} labelId={flipId}>
                <div role='group' aria-labelledby={flipId} className='grid grid-cols-2 gap-2'>
                    <Toggle pressed={settings.flipX} onPressedChange={(flipX) => onChange({ flipX })} disabled={isDisabled}>
                        <CaretsToAxisDashedVertical aria-hidden='true' />
                        {t('save.flipHorizontal')}
                    </Toggle>
                    <Toggle pressed={settings.flipY} onPressedChange={(flipY) => onChange({ flipY })} disabled={isDisabled}>
                        <CaretsToAxisDashedHorizontal aria-hidden='true' />
                        {t('save.flipVertical')}
                    </Toggle>
                </div>
            </GroupField>
            <FormField label={t('save.fileName')} htmlFor={fileNameId}>
                <InputGroup>
                    <Input
                        id={fileNameId}
                        value={settings.fileName}
                        onChange={(event) => onChange({ fileName: event.target.value })}
                        placeholder={defaultFileName}
                        disabled={isDisabled}
                        className='font-mono'
                    />
                    <InputGroupAddon className='font-mono'>.{EXPORT_FORMAT_LABEL[format].toLowerCase()}</InputGroupAddon>
                </InputGroup>
            </FormField>
        </FieldGroup>
    )
}
