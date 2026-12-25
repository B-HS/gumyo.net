'use client'

import { type FC, useId } from 'react'
import { useTranslations } from 'next-intl'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { DisplayPreferencesInput } from '@entities/iidx-rank/preferences/preferences.dto'
import { LOGO_OPACITY_STEP, MAX_LOGO_OPACITY, MIN_LOGO_OPACITY } from '@shared/iidx-rank/constants/display'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { SegmentedControl } from '@shared/ui/segmented-control'

type DisplaySettingsProps = {
    value: DisplayPreferencesInput
    isLoading: boolean
    isSaving: boolean
    isAuthenticated: boolean
    onPreview: (input: DisplayPreferencesInput) => void
    onSave: (input: DisplayPreferencesInput) => void
}

export const DisplaySettings: FC<DisplaySettingsProps> = ({ value, isLoading, isSaving, isAuthenticated, onPreview, onSave }) => {
    const t = useTranslations('display')
    const versionDisplayLabelId = useId()

    const logoOpacityDisplay = `${value.logoOpacity}%`

    return (
        <div className='grid gap-3' aria-busy={isLoading || isSaving}>
            <Field>
                <FieldLabel asChild>
                    <span id={versionDisplayLabelId}>{t('versionDisplay')}</span>
                </FieldLabel>
                {isLoading ? (
                    <Skeleton className='h-8 w-full' />
                ) : (
                    <SegmentedControl<DisplayPreferencesInput['versionDisplay']>
                        isFullWidth
                        aria-labelledby={versionDisplayLabelId}
                        options={[
                            { value: 'logo', label: t('logo') },
                            { value: 'title', label: t('seriesTitle') },
                        ]}
                        value={value.versionDisplay}
                        onChange={(versionDisplay) => onSave({ ...value, versionDisplay })}
                    />
                )}
            </Field>
            {value.versionDisplay === 'logo' && isLoading ? (
                <Field>
                    <div className='flex items-center justify-between gap-3'>
                        <FieldLabel asChild className='-my-0.5 min-w-0 leading-4'>
                            <span>{t('logoOpacity')}</span>
                        </FieldLabel>
                        <span className='shrink-0 font-mono text-2xs leading-none tabular-nums'>{logoOpacityDisplay}</span>
                    </div>
                    <Skeleton className='h-4 w-full' />
                </Field>
            ) : null}
            {value.versionDisplay === 'logo' && !isLoading ? (
                <LabeledSlider
                    label={t('logoOpacity')}
                    value={value.logoOpacity}
                    display={logoOpacityDisplay}
                    min={MIN_LOGO_OPACITY}
                    max={MAX_LOGO_OPACITY}
                    step={LOGO_OPACITY_STEP}
                    onChange={(logoOpacity) => onPreview({ ...value, logoOpacity })}
                    onCommit={(logoOpacity) => onSave({ ...value, logoOpacity })}
                />
            ) : null}
            <FieldDescription className='h-8'>{isAuthenticated ? t('signedInHint') : t('anonymousHint')}</FieldDescription>
            {isLoading || isSaving ? (
                <span role='status' className='sr-only'>
                    {isLoading ? t('loading') : t('saving')}
                </span>
            ) : null}
        </div>
    )
}
