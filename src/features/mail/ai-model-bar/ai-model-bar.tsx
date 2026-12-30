'use client'

import { RefreshCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiModel, AiProvider } from '@entities/ai/ai.type'
import { AiChatModelBar } from '@features/ai-chat/ai-chat-model-bar'
import { getAiModelFields } from '@features/ai-chat/get-ai-model-fields'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type AiModelBarProps = {
    providers: readonly AiProvider[]
    provider: string
    models: readonly AiModel[]
    modelId: string
    isLoadingModels: boolean
    isRefreshing: boolean
    onProviderChange: (provider: string) => void
    onModelChange: (modelId: string) => void
    onRefresh: () => void
}

/** The shared model bar with the words of the mail site. The model is searched by name, because some providers have a long list. */
export const AiModelBar: FC<AiModelBarProps> = ({ isRefreshing, onRefresh, ...choice }) => {
    const t = useTranslations('mail.ai')
    const tCommon = useTranslations('common')

    const labels = { provider: t('provider'), model: t('modelPlaceholder'), loading: tCommon('loading'), modelSearch: t('modelSearch') }

    return (
        <AiChatModelBar
            label={t('modelBar')}
            fields={getAiModelFields({ ...choice, labels })}
            end={
                <BarIconButton label={t('refreshModels')} isBusy={isRefreshing} onClick={onRefresh}>
                    <RefreshCw aria-hidden='true' />
                </BarIconButton>
            }
        />
    )
}
