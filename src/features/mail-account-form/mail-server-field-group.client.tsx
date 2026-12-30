'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'
import type { MailConnectionFormValues } from '@features/mail-account-form/mail-connection-form.schema'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'
import { SwitchField } from '@shared/ui/switch-field'

export type MailServerFieldGroupProps = {
    control: Control<MailConnectionFormValues>
    kind: 'imap' | 'smtp'
    labels: Pick<MailAccountFormLabels, 'server' | 'field' | 'tlsOffHint'>
    isLocked: boolean
}

const SERVER = {
    imap: { placeholder: 'imap.example.com', host: 'imapHost', port: 'imapPort', tls: 'imapTls' },
    smtp: { placeholder: 'smtp.example.com', host: 'smtpHost', port: 'smtpPort', tls: 'smtpTls' },
} as const

export const MailServerFieldGroup: FC<MailServerFieldGroupProps> = ({ control, kind, labels, isLocked }) => {
    const id = useId()
    const { placeholder, host: hostName, port: portName, tls: tlsName } = SERVER[kind]
    const { field: host, fieldState: hostState } = useController({ control, name: hostName })
    const { field: port, fieldState: portState } = useController({ control, name: portName })
    const { field: tls } = useController({ control, name: tlsName })

    const hostId = `${id}-host`
    const portId = `${id}-port`
    const hostError = hostState.error?.message
    const portError = portState.error?.message

    return (
        <fieldset className='flex min-w-0 flex-col gap-3'>
            <legend className='mb-3 text-xs leading-4 font-semibold text-foreground'>{labels.server[kind]}</legend>
            <div className='grid grid-cols-[minmax(0,1fr)_6rem] items-start gap-3'>
                <FormField label={labels.field.host} htmlFor={hostId} error={hostError}>
                    <Input
                        {...host}
                        {...getFormControlProps({ id: hostId, error: hostError })}
                        placeholder={placeholder}
                        inputMode='url'
                        autoComplete='off'
                        autoCapitalize='none'
                        spellCheck={false}
                        readOnly={isLocked}
                    />
                </FormField>
                <FormField label={labels.field.port} htmlFor={portId} error={portError}>
                    <Input
                        {...port}
                        {...getFormControlProps({ id: portId, error: portError })}
                        inputMode='numeric'
                        autoComplete='off'
                        readOnly={isLocked}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </div>
            <SwitchField
                id={`${id}-tls`}
                label={labels.field.tls}
                description={tls.value ? undefined : labels.tlsOffHint}
                checked={tls.value}
                disabled={isLocked}
                onBlur={tls.onBlur}
                onCheckedChange={tls.onChange}
            />
        </fieldset>
    )
}
