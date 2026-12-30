'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { translateMessage } from '@shared/trip/lib/message-key'
import { FormField, type FormFieldProps } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'

export type TripFormControlProps = ReturnType<typeof getFormControlProps>

export type TripFormFieldProps = Omit<FormFieldProps, 'children'> & { children: (control: TripFormControlProps) => ReactNode }

/**
 * Form field that translates a message key in `error`. Spread the argument of `children` on the control so that it is tied to the label, the hint and the error.
 */
export const TripFormField: FC<TripFormFieldProps> = ({ htmlFor, hint, error, children, ...props }) => {
    const t = useTranslations()

    return (
        <FormField htmlFor={htmlFor} hint={hint} error={error && translateMessage(t, error)} {...props}>
            {children(getFormControlProps({ id: htmlFor, error, hasHint: Boolean(hint) }))}
        </FormField>
    )
}
