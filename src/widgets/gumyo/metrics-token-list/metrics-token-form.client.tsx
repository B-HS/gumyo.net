'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type RefObject, useId, useRef } from 'react'
import { type FieldErrors, useController, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { METRICS_TOKEN_DEFAULT_DAILY_LIMIT, METRICS_TOKEN_SCOPES, type MetricsTokenInput } from '@entities/gumyo/metrics-token/metrics-token.schema'
import { ChoiceField } from '@features/gumyo/choice-field/choice-field'
import { CREDENTIAL_LIFETIMES, type CredentialLifetime } from '@features/gumyo/credential-lifetime/credential-lifetime.constant'
import { NO_EXPIRY_LABEL } from '@shared/gumyo/constants/label'
import { DialogForm } from '@shared/ui/dialog-form'
import { formatCount } from '@shared/ui/format-count'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { metricsTokenFormSchema, type MetricsTokenFormValues, toMetricsTokenInput } from '@widgets/gumyo/metrics-token-list/metrics-token-form.schema'
import { METRICS_TOKEN_SCOPE_LABEL } from '@widgets/gumyo/metrics-token-list/metrics-token.constant'

type MetricsTokenFormProps = {
    aliasRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (input: MetricsTokenInput) => void
}

const LIFETIME_LABEL = { '30d': '30일', '90d': '90일', '1y': '1년', 'forever': NO_EXPIRY_LABEL } as const satisfies Record<CredentialLifetime, string>

export const MetricsTokenForm: FC<MetricsTokenFormProps> = ({ aliasRef, isPending, onSubmit }) => {
    const dailyLimitRef = useRef<HTMLInputElement>(null)

    const id = useId()
    const { control, handleSubmit } = useForm<MetricsTokenFormValues>({
        resolver: zodResolver(metricsTokenFormSchema),
        defaultValues: { alias: '', scope: 'client', lifetime: 'forever', dailyLimit: '' },
        shouldFocusError: false,
    })
    const { field: alias, fieldState: aliasState } = useController({ control, name: 'alias' })
    const { field: scope } = useController({ control, name: 'scope' })
    const { field: lifetime } = useController({ control, name: 'lifetime' })
    const { field: dailyLimit, fieldState: dailyLimitState } = useController({ control, name: 'dailyLimit' })

    const aliasId = `${id}-alias`
    const dailyLimitId = `${id}-daily-limit`
    const aliasError = aliasState.error?.message
    const dailyLimitError = dailyLimitState.error?.message

    const handleInvalid = (errors: FieldErrors<MetricsTokenFormValues>) => {
        const invalidRef = errors.alias ? aliasRef : dailyLimitRef
        invalidRef.current?.focus()
    }

    return (
        <DialogForm
            submitLabel='발급'
            cancelLabel='취소'
            busyLabel='발급하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit((values) => onSubmit(toMetricsTokenInput(values)), handleInvalid)()}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <FormField label='별칭' htmlFor={aliasId} error={aliasError}>
                    <Input
                        ref={aliasRef}
                        {...getFormControlProps({ id: aliasId, error: aliasError })}
                        name={alias.name}
                        value={alias.value}
                        autoComplete='off'
                        onBlur={alias.onBlur}
                        onChange={alias.onChange}
                    />
                </FormField>
                <ChoiceField
                    label='범위'
                    options={METRICS_TOKEN_SCOPES.map((value) => ({ value, label: METRICS_TOKEN_SCOPE_LABEL[value] }))}
                    value={scope.value}
                    onChange={scope.onChange}
                    onBlur={scope.onBlur}
                    hint={scope.value === 'admin' ? '기록을 읽고 토큰을 발급하고 폐기할 수 있습니다.' : '기록을 보내기만 합니다.'}
                    className='grid-cols-2'
                />
                <ChoiceField
                    label='만료'
                    options={CREDENTIAL_LIFETIMES.map((value) => ({ value, label: LIFETIME_LABEL[value] }))}
                    value={lifetime.value}
                    onChange={lifetime.onChange}
                    onBlur={lifetime.onBlur}
                    className='grid-cols-2 sm:grid-cols-4'
                />
                <FormField
                    label='하루 한도'
                    htmlFor={dailyLimitId}
                    labelAside='선택'
                    hint={`비우면 하루 ${formatCount(METRICS_TOKEN_DEFAULT_DAILY_LIMIT)}건입니다.`}
                    error={dailyLimitError}>
                    <Input
                        ref={dailyLimitRef}
                        {...getFormControlProps({ id: dailyLimitId, error: dailyLimitError, hasHint: true })}
                        name={dailyLimit.name}
                        value={dailyLimit.value}
                        inputMode='numeric'
                        autoComplete='off'
                        onBlur={dailyLimit.onBlur}
                        onChange={dailyLimit.onChange}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}
