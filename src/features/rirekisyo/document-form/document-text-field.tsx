'use client'

import { type ComponentProps, type FC, useId } from 'react'
import { type FieldPathByValue, useController, useFormContext } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { FormField } from '@shared/ui/form-field'

type DocumentTextFieldProps = Pick<ComponentProps<typeof Input>, 'type' | 'min' | 'placeholder' | 'maxLength' | 'required' | 'className'> & {
    name: FieldPathByValue<DocumentFormValues, string>
    label: string
    /** Draws a text area of this height that grows with its text. */
    rows?: number
    /** Leaves only the input. The label still names it for screen readers. */
    isLabelHidden?: boolean
}

export const DocumentTextField: FC<DocumentTextFieldProps> = ({ name, label, rows, isLabelHidden = false, ...props }) => {
    const id = useId()
    const { control } = useFormContext<DocumentFormValues>()
    const { field } = useController({ control, name })

    const inputProps = { ...field, id, 'value': String(field.value), 'aria-label': isLabelHidden ? label : undefined }
    const input =
        rows === undefined ? (
            <Input {...props} {...inputProps} />
        ) : (
            <Textarea {...inputProps} rows={rows} placeholder={props.placeholder} className='field-sizing-content min-h-16' />
        )

    return isLabelHidden ? (
        input
    ) : (
        <FormField label={label} htmlFor={id}>
            {input}
        </FormField>
    )
}
