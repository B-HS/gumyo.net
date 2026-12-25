'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type RefObject, useId, useRef } from 'react'
import { type FieldErrors, useController, useForm } from 'react-hook-form'
import { Field, FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { RadioGroup, RadioGroupItem } from '@sharpening/core/components/radio-group'
import { METRICS_TOKEN_DEFAULT_DAILY_LIMIT, METRICS_TOKEN_SCOPES, type MetricsTokenInput } from '@entities/gumyo/metrics-token/metrics-token.schema'
import { DialogForm } from '@shared/ui/dialog-form'
import { formatCount } from '@shared/ui/format-count'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import {
    metricsTokenFormSchema,
    type MetricsTokenFormValues,
    toMetricsTokenInput,
    TOKEN_LIFETIMES,
    type TokenLifetime,
} from '@widgets/gumyo/metrics-token-list/metrics-token-form.schema'
import { METRICS_TOKEN_SCOPE_LABEL } from '@widgets/gumyo/metrics-token-list/metrics-token.constant'

type MetricsTokenFormProps = {
    aliasRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (input: MetricsTokenInput) => void
}

const LIFETIME_LABEL = { '30d': '30일', '90d': '90일', '1y': '1년', 'forever': '무기한' } as const satisfies Record<TokenLifetime, string>
const CHOICE_CLASS_NAME =
    'flex h-9 items-center gap-2 border border-border px-2.5 text-xs whitespace-nowrap tabular-nums transition-colors hover:bg-muted/60 has-data-[state=checked]:bg-muted/60'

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
    const scopeLabelId = `${id}-scope`
    const scopeHintId = `${id}-scope-hint`
    const lifetimeLabelId = `${id}-lifetime`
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
            <div className='flex min-h-0 flex-col gap-4 overflow-y-auto p-4'>
                <FormField label='별칭' htmlFor={aliasId} error={aliasError}>
                    <Input
                        ref={aliasRef}
                        id={aliasId}
                        name={alias.name}
                        value={alias.value}
                        autoComplete='off'
                        aria-invalid={aliasError ? true : undefined}
                        aria-describedby={aliasError ? `${aliasId}-error` : undefined}
                        onBlur={alias.onBlur}
                        onChange={alias.onChange}
                    />
                </FormField>
                <Field>
                    <FieldLabel id={scopeLabelId} asChild>
                        <span>범위</span>
                    </FieldLabel>
                    <RadioGroup
                        value={scope.value}
                        aria-labelledby={scopeLabelId}
                        aria-describedby={scopeHintId}
                        onValueChange={scope.onChange}
                        onBlur={scope.onBlur}
                        className='grid-cols-2'>
                        {METRICS_TOKEN_SCOPES.map((value) => (
                            <label key={value} className={CHOICE_CLASS_NAME}>
                                <RadioGroupItem value={value} />
                                {METRICS_TOKEN_SCOPE_LABEL[value]}
                            </label>
                        ))}
                    </RadioGroup>
                    <FieldDescription id={scopeHintId} role='status'>
                        {scope.value === 'admin' ? '기록을 읽고 토큰을 발급하고 폐기할 수 있습니다.' : '기록을 보내기만 합니다.'}
                    </FieldDescription>
                </Field>
                <Field>
                    <FieldLabel id={lifetimeLabelId} asChild>
                        <span>만료</span>
                    </FieldLabel>
                    <RadioGroup
                        value={lifetime.value}
                        aria-labelledby={lifetimeLabelId}
                        onValueChange={lifetime.onChange}
                        onBlur={lifetime.onBlur}
                        className='grid-cols-2 sm:grid-cols-4'>
                        {TOKEN_LIFETIMES.map((value) => (
                            <label key={value} className={CHOICE_CLASS_NAME}>
                                <RadioGroupItem value={value} />
                                {LIFETIME_LABEL[value]}
                            </label>
                        ))}
                    </RadioGroup>
                </Field>
                <FormField
                    label='하루 한도'
                    htmlFor={dailyLimitId}
                    labelAside='선택'
                    hint={`비우면 하루 ${formatCount(METRICS_TOKEN_DEFAULT_DAILY_LIMIT)}건입니다.`}
                    error={dailyLimitError}>
                    <Input
                        ref={dailyLimitRef}
                        id={dailyLimitId}
                        name={dailyLimit.name}
                        value={dailyLimit.value}
                        inputMode='numeric'
                        autoComplete='off'
                        aria-invalid={dailyLimitError ? true : undefined}
                        aria-describedby={joinIds(`${dailyLimitId}-hint`, Boolean(dailyLimitError) && `${dailyLimitId}-error`)}
                        onBlur={dailyLimit.onBlur}
                        onChange={dailyLimit.onChange}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}
