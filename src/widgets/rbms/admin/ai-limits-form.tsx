'use client'

import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { useSaveAiOperatorLimits } from '@entities/rbms/ai/ai.query'
import { AI_FORM_LIMIT, type AiOperatorLimits } from '@entities/rbms/ai/ai.schema'
import { AiLimitNumberField } from '@features/rbms/ai-settings/ai-limit-number-field'
import { parseLimitInput } from '@features/rbms/ai-settings/parse-limit-input'
import { formatKstDateTime } from '@shared/lib/date'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { BusyButton } from '@shared/ui/busy-button'

type AiLimitsFormProps = { limits: AiOperatorLimits }

export const AiLimitsForm: FC<AiLimitsFormProps> = ({ limits }) => {
    const [dailyCallsDraft, setDailyCallsDraft] = useState<string | null>(null)
    const [concurrentRunsDraft, setConcurrentRunsDraft] = useState<string | null>(null)
    const [monthlyTokenLimitDraft, setMonthlyTokenLimitDraft] = useState<string | null>(null)

    const t = useTranslations('browse.admin.aiLimits')
    const id = useId()
    const save = useSaveAiOperatorLimits()
    const runSave = useSingleFlight()

    const dailyCallsText = dailyCallsDraft ?? String(limits.daily_calls)
    const concurrentRunsText = concurrentRunsDraft ?? String(limits.concurrent_runs)
    const monthlyTokenLimitText = monthlyTokenLimitDraft ?? limits.default_monthly_token_limit?.toString() ?? ''
    const dailyCalls = parseLimitInput(dailyCallsText, { min: 1, max: AI_FORM_LIMIT.DAILY_CALLS_MAX })
    const concurrentRuns = parseLimitInput(concurrentRunsText, { min: 1, max: AI_FORM_LIMIT.CONCURRENT_RUNS_MAX })
    const isMonthlyTokenLimitBlank = monthlyTokenLimitText.trim() === ''
    const monthlyTokenLimit = isMonthlyTokenLimitBlank
        ? null
        : parseLimitInput(monthlyTokenLimitText, { min: 1, max: AI_FORM_LIMIT.MONTHLY_TOKEN_LIMIT_MAX })
    const hasMonthlyTokenLimitError = !isMonthlyTokenLimitBlank && monthlyTokenLimit === null
    const isValid = dailyCalls !== null && concurrentRuns !== null && !hasMonthlyTokenLimitError
    const isDirty =
        dailyCalls !== limits.daily_calls || concurrentRuns !== limits.concurrent_runs || monthlyTokenLimit !== limits.default_monthly_token_limit

    const getRangeError = (hasError: boolean, max: number) => (hasError ? t('rangeError', { max }) : undefined)

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (dailyCalls === null || concurrentRuns === null || hasMonthlyTokenLimitError || !isDirty) return

        runSave(() =>
            save.mutateAsync(
                { daily_calls: dailyCalls, concurrent_runs: concurrentRuns, default_monthly_token_limit: monthlyTokenLimit },
                {
                    onSuccess: () => {
                        setDailyCallsDraft(null)
                        setConcurrentRunsDraft(null)
                        setMonthlyTokenLimitDraft(null)
                        toast.success(t('saved'))
                    },
                },
            ),
        )
    }

    return (
        <form noValidate className='flex max-w-xl flex-col gap-4 p-3.5' onSubmit={handleSubmit}>
            <AiLimitNumberField
                id={`${id}-daily-calls`}
                label={t('dailyCalls')}
                value={dailyCallsText}
                onValueChange={setDailyCallsDraft}
                description={t('dailyCallsDescription')}
                error={getRangeError(dailyCalls === null, AI_FORM_LIMIT.DAILY_CALLS_MAX)}
            />
            <AiLimitNumberField
                id={`${id}-concurrent-runs`}
                label={t('concurrentRuns')}
                value={concurrentRunsText}
                onValueChange={setConcurrentRunsDraft}
                description={t('concurrentRunsDescription')}
                error={getRangeError(concurrentRuns === null, AI_FORM_LIMIT.CONCURRENT_RUNS_MAX)}
            />
            <AiLimitNumberField
                id={`${id}-monthly-token-limit`}
                label={t('monthlyTokenLimit')}
                value={monthlyTokenLimitText}
                onValueChange={setMonthlyTokenLimitDraft}
                placeholder={t('monthlyTokenLimitPlaceholder')}
                description={t('monthlyTokenLimitDescription')}
                error={getRangeError(hasMonthlyTokenLimitError, AI_FORM_LIMIT.MONTHLY_TOKEN_LIMIT_MAX)}
            />
            <div className='flex flex-wrap items-center gap-3'>
                <BusyButton type='submit' isBusy={save.isPending} disabled={!isValid || !isDirty}>
                    {t('save')}
                </BusyButton>
                <span className='text-2xs leading-4 text-muted-foreground'>
                    {limits.updated_at === null
                        ? t('neverChanged')
                        : t('lastChanged', { time: formatKstDateTime(new Date(limits.updated_at).toISOString()) })}
                </span>
            </div>
        </form>
    )
}
