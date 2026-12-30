'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { TriangleAlert } from 'lucide-react'
import type { FC, RefObject } from 'react'
import { type FieldErrors, useController, useForm } from 'react-hook-form'
import type { AiConnectInput, AiProviderName } from '@entities/ai/ai.type'
import { ActionAlert } from '@shared/ui/action-alert'
import { DialogForm } from '@shared/ui/dialog-form'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'
import {
    AI_CREDENTIALS_BY_METHOD,
    aiConnectFormSchema,
    type AiConnectFormValues,
    type AiConnectMethod,
    toAiConnectInput,
} from '@widgets/gumyo/ai-connection/ai-connect-form.schema'
import { AiCredentialField } from '@widgets/gumyo/ai-connection/ai-credential-field.client'

type AiConnectFormProps = {
    provider: AiProviderName
    initialMethod: AiConnectMethod
    firstInputRef: RefObject<HTMLInputElement | null>
    /** Why the last attempt was refused. */
    error?: string
    isPending: boolean
    onSubmit: (input: AiConnectInput) => void
}

const CODEX_METHOD_OPTIONS = [
    { value: 'token', label: '토큰 하나' },
    { value: 'oauth', label: '토큰 세 개' },
] as const
const CODEX_METHOD_HINT = {
    token: '토큰이 만료되면 다시 연결해야 합니다.',
    oauth: '토큰이 만료되면 자동으로 갱신합니다.',
} as const

export const AiConnectForm: FC<AiConnectFormProps> = ({ provider, initialMethod, firstInputRef, error, isPending, onSubmit }) => {
    const { control, handleSubmit, setFocus, clearErrors } = useForm<AiConnectFormValues>({
        resolver: zodResolver(aiConnectFormSchema),
        defaultValues: { method: initialMethod, apiKey: '', accessToken: '', idToken: '', refreshToken: '', accountId: '' },
        shouldFocusError: false,
    })
    const { field: method } = useController({ control, name: 'method' })

    const names = AI_CREDENTIALS_BY_METHOD[method.value]

    const handleInvalid = (errors: FieldErrors<AiConnectFormValues>) => {
        const invalidName = names.find((name) => errors[name])
        if (invalidName === undefined) return
        if (invalidName === names[0]) firstInputRef.current?.focus()
        else setFocus(invalidName)
    }

    const handleMethodChange = (nextMethod: AiConnectMethod) => {
        clearErrors()
        method.onChange(nextMethod)
    }

    return (
        <DialogForm
            submitLabel='연결'
            cancelLabel='취소'
            busyLabel='확인하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onSubmit(toAiConnectInput(provider, values)), handleInvalid)()}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                {method.value === 'apikey' ? null : (
                    <div className='flex flex-col gap-2'>
                        <SegmentedControl
                            aria-label='넣는 방식'
                            options={CODEX_METHOD_OPTIONS}
                            value={method.value}
                            isFullWidth
                            disabled={isPending}
                            onChange={handleMethodChange}
                        />
                        <p role='status' className='text-2xs leading-4 text-muted-foreground'>
                            {CODEX_METHOD_HINT[method.value]}
                        </p>
                    </div>
                )}
                {names.map((name, index) => (
                    <AiCredentialField
                        key={name}
                        control={control}
                        name={name}
                        hint={name === 'accountId' ? '비우면 토큰으로 찾습니다.' : undefined}
                        inputRef={index === 0 ? firstInputRef : undefined}
                    />
                ))}
                <div role='alert' className='empty:hidden'>
                    {error ? <ActionAlert variant='destructive' icon={<TriangleAlert />} description={error} /> : null}
                </div>
            </ScrollFrame>
        </DialogForm>
    )
}
