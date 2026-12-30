'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'
import type { MailConnectionFormValues } from '@features/mail-account-form/mail-connection-form.schema'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'
import { PasswordInput } from '@shared/ui/password-input'

type MailConnectFieldProps = {
    control: Control<MailConnectionFormValues>
    name: 'email' | 'displayName' | 'username' | 'password'
    labels: Pick<MailAccountFormLabels, 'field' | 'optional' | 'showPassword' | 'hidePassword'>
    isOptional?: boolean
    hint?: string
    isLocked: boolean
}

export const MailConnectField: FC<MailConnectFieldProps> = ({ control, name, labels, isOptional = false, hint, isLocked }) => {
    const id = useId()
    const { field, fieldState } = useController({ control, name })

    const error = fieldState.error?.message
    const inputProps = {
        ...field,
        ...getFormControlProps({ id, error, hasHint: Boolean(hint) }),
        readOnly: isLocked,
    }

    return (
        <FormField label={labels.field[name]} htmlFor={id} labelAside={isOptional ? labels.optional : undefined} hint={hint} error={error}>
            {name === 'password' ? (
                <PasswordInput {...inputProps} autoComplete='new-password' showLabel={labels.showPassword} hideLabel={labels.hidePassword} />
            ) : (
                <Input
                    {...inputProps}
                    inputMode={name === 'email' ? 'email' : undefined}
                    autoComplete='off'
                    autoCapitalize={name === 'displayName' ? undefined : 'none'}
                    spellCheck={false}
                />
            )}
        </FormField>
    )
}
