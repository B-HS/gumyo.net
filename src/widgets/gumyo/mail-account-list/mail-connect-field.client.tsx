'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { MailConnectionFormValues } from '@features/gumyo/mail-account/mail-connection-form.schema'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { PasswordInput } from '@shared/ui/password-input'

type MailConnectFieldProps = {
    control: Control<MailConnectionFormValues>
    name: 'email' | 'displayName' | 'username' | 'password'
    label: string
    isOptional?: boolean
    hint?: string
    isLocked: boolean
}

export const MailConnectField: FC<MailConnectFieldProps> = ({ control, name, label, isOptional = false, hint, isLocked }) => {
    const id = useId()
    const { field, fieldState } = useController({ control, name })

    const error = fieldState.error?.message
    const inputProps = {
        ...field,
        id,
        'readOnly': isLocked,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': joinIds(Boolean(hint) && `${id}-hint`, Boolean(error) && `${id}-error`),
    }

    return (
        <FormField label={label} htmlFor={id} labelAside={isOptional ? '선택' : undefined} hint={hint} error={error}>
            {name === 'password' ? (
                <PasswordInput {...inputProps} autoComplete='new-password' showLabel='비밀번호 보기' hideLabel='비밀번호 숨기기' />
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
