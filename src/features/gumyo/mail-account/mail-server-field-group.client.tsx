'use client'

import { type FC, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { MailConnectionFormValues } from '@features/gumyo/mail-account/mail-connection-form.schema'
import { FormField } from '@shared/ui/form-field'
import { SwitchField } from '@shared/ui/switch-field'

type MailServerFieldGroupProps = { control: Control<MailConnectionFormValues>; kind: 'imap' | 'smtp'; isLocked: boolean }

const SERVER = {
    imap: { title: '받는 서버(IMAP)', placeholder: 'imap.example.com', host: 'imapHost', port: 'imapPort', tls: 'imapTls' },
    smtp: { title: '보내는 서버(SMTP)', placeholder: 'smtp.example.com', host: 'smtpHost', port: 'smtpPort', tls: 'smtpTls' },
} as const

export const MailServerFieldGroup: FC<MailServerFieldGroupProps> = ({ control, kind, isLocked }) => {
    const id = useId()
    const { title, placeholder, host: hostName, port: portName, tls: tlsName } = SERVER[kind]
    const { field: host, fieldState: hostState } = useController({ control, name: hostName })
    const { field: port, fieldState: portState } = useController({ control, name: portName })
    const { field: tls } = useController({ control, name: tlsName })

    const hostId = `${id}-host`
    const portId = `${id}-port`
    const hostError = hostState.error?.message
    const portError = portState.error?.message

    return (
        <fieldset className='flex min-w-0 flex-col gap-3'>
            <legend className='mb-3 text-xs leading-4 font-semibold text-foreground'>{title}</legend>
            <div className='grid grid-cols-[minmax(0,1fr)_6rem] items-start gap-3'>
                <FormField label='주소' htmlFor={hostId} error={hostError}>
                    <Input
                        {...host}
                        id={hostId}
                        placeholder={placeholder}
                        inputMode='url'
                        autoComplete='off'
                        autoCapitalize='none'
                        spellCheck={false}
                        readOnly={isLocked}
                        aria-invalid={hostError ? true : undefined}
                        aria-describedby={hostError ? `${hostId}-error` : undefined}
                    />
                </FormField>
                <FormField label='포트' htmlFor={portId} error={portError}>
                    <Input
                        {...port}
                        id={portId}
                        inputMode='numeric'
                        autoComplete='off'
                        readOnly={isLocked}
                        aria-invalid={portError ? true : undefined}
                        aria-describedby={portError ? `${portId}-error` : undefined}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </div>
            <SwitchField
                id={`${id}-tls`}
                label='TLS 로 연결'
                description={tls.value ? undefined : '비밀번호가 암호화되지 않은 채 전송될 수 있습니다.'}
                checked={tls.value}
                disabled={isLocked}
                onBlur={tls.onBlur}
                onCheckedChange={tls.onChange}
            />
        </fieldset>
    )
}
