'use client'

import type { FC } from 'react'
import { Field, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { ColorPicker, type ColorPickerProps } from '@shared/ui/color-picker'

export type CalendarColorFieldProps = ColorPickerProps & { error?: string }

export const CalendarColorField: FC<CalendarColorFieldProps> = ({ label, error, ...props }) => (
    <Field data-slot='calendar-color-field' className='min-w-0'>
        <FieldLabel asChild data-invalid={Boolean(error)}>
            <span>{label}</span>
        </FieldLabel>
        <ColorPicker label={label} {...props} />
        <FieldError className='leading-4'>{error}</FieldError>
    </Field>
)
