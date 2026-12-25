'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { FieldError } from '@sharpening/core/components/field'
import { Input, type InputProps } from '@sharpening/core/components/input'
import type { SiteLinkSection } from '@entities/site-settings/site-link.schema'
import {
    getSiteSettingsErrorText,
    type SiteSettingsErrorLabels,
    type SiteSettingsFormValues,
} from '@features/site-settings-form/site-settings-form.schema'

export type SiteLinkTextFieldProps = Pick<
    InputProps,
    'type' | 'inputMode' | 'spellCheck' | 'placeholder' | 'disabled' | 'className' | 'aria-label'
> & {
    control: Control<SiteSettingsFormValues>
    name: `${SiteLinkSection}.${number}.${'label' | 'href'}`
    max: number
    errorLabels: SiteSettingsErrorLabels
}

export const SiteLinkTextField: FC<SiteLinkTextFieldProps> = ({ control, name, max, errorLabels, disabled, ...inputProps }) => {
    const errorId = useId()
    const {
        field: { ref, value, onChange, onBlur },
        fieldState,
    } = useController({ control, name })

    const error = disabled ? undefined : getSiteSettingsErrorText(errorLabels, fieldState.error?.message, max)

    return (
        <div data-slot='site-link-text-field' className='flex min-w-0 flex-col gap-1'>
            <Input
                {...inputProps}
                ref={ref}
                name={name}
                disabled={disabled}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
            />
            <FieldError id={errorId} className='leading-4'>
                {error}
            </FieldError>
        </div>
    )
}
