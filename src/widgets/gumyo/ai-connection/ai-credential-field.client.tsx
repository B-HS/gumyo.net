'use client'

import { type FC, type RefObject, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import { PasswordInput } from '@shared/ui/password-input'
import { AI_CREDENTIAL, type AiConnectFormValues, type AiCredentialName } from '@widgets/gumyo/ai-connection/ai-connect-form.schema'

type AiCredentialFieldProps = {
    control: Control<AiConnectFormValues>
    name: AiCredentialName
    hint?: string
    /** Takes the place of the ref that the form uses to move the focus. */
    inputRef?: RefObject<HTMLInputElement | null>
}

/** One credential. Everything but the account ID is masked. */
export const AiCredentialField: FC<AiCredentialFieldProps> = ({ control, name, hint, inputRef }) => {
    const id = useId()
    const { field, fieldState } = useController({ control, name })

    const { label, isOptional } = AI_CREDENTIAL[name]
    const error = fieldState.error?.message
    const inputProps = {
        id,
        'ref': inputRef ?? field.ref,
        'name': field.name,
        'value': field.value,
        'autoComplete': 'off',
        'spellCheck': false,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': joinIds(Boolean(hint) && `${id}-hint`, Boolean(error) && `${id}-error`),
        'onBlur': field.onBlur,
        'onChange': field.onChange,
        'className': 'font-mono',
    } as const

    return (
        <FormField label={label} htmlFor={id} labelAside={isOptional ? '선택' : undefined} hint={hint} error={error}>
            {name === 'accountId' ? (
                <Input {...inputProps} />
            ) : (
                <PasswordInput {...inputProps} showLabel={`${label} 보기`} hideLabel={`${label} 가리기`} />
            )}
        </FormField>
    )
}
