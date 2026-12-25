'use client'
'use no memo'

import type { ComponentProps, FC } from 'react'
import { type FieldPath, type RegisterOptions, useFormContext, useFormState } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { FORM_TEXTAREA_CLASS } from '@features/trip/form/form-value'
import type { InfoSectionsFormInput, InfoSectionsFormValues } from '@features/trip/form/trip-form.schema'
import { TripFormField } from '@features/trip/form-field/trip-form-field'

export type InfoTextFieldProps = Pick<ComponentProps<typeof Input>, 'type' | 'placeholder'> & {
    name: FieldPath<InfoSectionsFormInput>
    label: string
    options?: Pick<RegisterOptions<InfoSectionsFormInput>, 'setValueAs'>
    isMultiline?: boolean
    className?: string
}

export const InfoTextField: FC<InfoTextFieldProps> = ({ name, label, options, isMultiline = false, className, ...props }) => {
    const { control, register, getFieldState } = useFormContext<InfoSectionsFormInput, unknown, InfoSectionsFormValues>()
    const formState = useFormState({ control, name })

    return (
        <TripFormField
            htmlFor={`info-${name.replaceAll('.', '-')}`}
            label={label}
            error={getFieldState(name, formState).error?.message}
            className={className}>
            {(controlProps) =>
                isMultiline ? (
                    <Textarea {...controlProps} className={FORM_TEXTAREA_CLASS} {...register(name, options)} />
                ) : (
                    <Input {...props} {...controlProps} {...register(name, options)} />
                )
            }
        </TripFormField>
    )
}
