'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import {
    getSiteSettingsErrorText,
    SITE_PROFILE_TEXT_RULE,
    type SiteProfileTextField as SiteProfileTextFieldName,
    type SiteSettingsErrorLabels,
    type SiteSettingsFormValues,
} from '@features/site-settings-form/site-settings-form.schema'
import { SettingsRow } from '@shared/ui/settings-row'

export type SiteProfileTextFieldLabels = { label: string; description: string; placeholder: string }

export type SiteProfileTextFieldProps = {
    control: Control<SiteSettingsFormValues>
    field: SiteProfileTextFieldName
    labels: SiteProfileTextFieldLabels
    errorLabels: SiteSettingsErrorLabels
}

export const SiteProfileTextField: FC<SiteProfileTextFieldProps> = ({ control, field, labels, errorLabels }) => {
    const id = useId()
    const {
        field: { ref, name, value, onChange, onBlur },
        fieldState,
    } = useController({ control, name: `profile.${field}` })

    const descriptionId = `${id}-description`
    const errorId = `${id}-error`
    const error = getSiteSettingsErrorText(errorLabels, fieldState.error?.message, SITE_PROFILE_TEXT_RULE[field].max)

    return (
        <SettingsRow
            label={labels.label}
            htmlFor={id}
            description={labels.description}
            descriptionId={descriptionId}
            error={error}
            errorId={errorId}
            controlClassName='px-2'>
            <Input
                ref={ref}
                id={id}
                name={name}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                placeholder={labels.placeholder}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${errorId} ${descriptionId}` : descriptionId}
            />
        </SettingsRow>
    )
}
