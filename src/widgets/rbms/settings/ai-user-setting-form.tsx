'use client'

import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { useSaveAiUserSetting } from '@entities/rbms/ai/ai.query'
import { AI_FORM_LIMIT, type AiCredential, type AiUserSetting } from '@entities/rbms/ai/ai.schema'
import { AiLimitNumberField } from '@features/rbms/ai-settings/ai-limit-number-field'
import { parseLimitInput } from '@features/rbms/ai-settings/parse-limit-input'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { useSingleFlight } from '@shared/rbms/hooks/use-single-flight'
import { BusyButton } from '@shared/ui/busy-button'
import { formatCount } from '@shared/ui/format-count'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'

const AUTO_PROVIDER = 'auto'

type AiUserSettingFormProps = { setting: AiUserSetting; credentials: readonly AiCredential[] }

export const AiUserSettingForm: FC<AiUserSettingFormProps> = ({ setting, credentials }) => {
    const [providerDraft, setProviderDraft] = useState<string | null>(null)
    const [limitDraft, setLimitDraft] = useState<string | null>(null)

    const t = useTranslations('settings.userSettingForm')
    const tUi = useTranslations('ui')
    const id = useId()
    const save = useSaveAiUserSetting()
    const runSave = useSingleFlight()

    const findProvider = (value: string | null) => credentials.find(({ provider }) => provider === value)?.provider ?? null

    const savedProvider = findProvider(setting.default_provider)
    const nextProvider = providerDraft === null ? savedProvider : findProvider(providerDraft)
    const limitText = limitDraft ?? setting.monthly_token_limit?.toString() ?? ''
    const isLimitBlank = limitText.trim() === ''
    const nextLimit = isLimitBlank ? null : parseLimitInput(limitText, { min: 1, max: AI_FORM_LIMIT.MONTHLY_TOKEN_LIMIT_MAX })
    const hasLimitError = !isLimitBlank && nextLimit === null
    const isDirty = nextLimit !== setting.monthly_token_limit || nextProvider !== savedProvider
    const canSave = isDirty && !hasLimitError
    const providerId = `${id}-provider`

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!canSave) return

        runSave(() =>
            save.mutateAsync(
                { monthly_token_limit: nextLimit, default_provider: nextProvider },
                {
                    onSuccess: () => {
                        setProviderDraft(null)
                        setLimitDraft(null)
                        toast.success(t('saved'))
                    },
                },
            ),
        )
    }

    return (
        <form noValidate className='flex max-w-xl flex-col gap-4 px-3.5 pt-1 pb-3.5' onSubmit={handleSubmit}>
            <FormField label={t('providerLabel')} htmlFor={providerId} hint={t('providerDescription')}>
                <OptionSelect
                    id={providerId}
                    aria-describedby={`${providerId}-hint`}
                    className='w-64 max-w-full'
                    options={[
                        { value: AUTO_PROVIDER, label: t('providerAuto') },
                        ...credentials.map(({ provider }) => ({ value: provider, label: AI_PROVIDER_LABEL[provider] })),
                    ]}
                    value={nextProvider ?? AUTO_PROVIDER}
                    onValueChange={setProviderDraft}
                />
            </FormField>
            <AiLimitNumberField
                id={`${id}-limit`}
                label={t('limitLabel')}
                value={limitText}
                onValueChange={setLimitDraft}
                placeholder={t('limitPlaceholder')}
                description={t('limitDescription')}
                error={hasLimitError ? t('limitError', { max: formatCount(AI_FORM_LIMIT.MONTHLY_TOKEN_LIMIT_MAX) }) : undefined}
            />
            <div>
                <BusyButton type='submit' isBusy={save.isPending} disabled={!canSave}>
                    {tUi('save')}
                </BusyButton>
            </div>
        </form>
    )
}
