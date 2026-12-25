'use client'

import { RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Combobox } from '@sharpening/core/components/combobox'
import { Spinner } from '@sharpening/core/components/spinner'
import type { AiModel, AiProvider, AiProviderName } from '@entities/ai/ai.type'
import { AiProviderMenu } from '@features/mail/ai-model-bar/ai-provider-menu'

export type AiModelBarProps = {
    providers: readonly AiProvider[]
    provider: AiProviderName
    onProviderChange: (provider: AiProviderName) => void
    models: readonly AiModel[]
    modelId: string | null
    onModelChange: (modelId: string) => void
    onRefresh: () => void
    isRefreshing: boolean
}

export const AiModelBar: FC<AiModelBarProps> = ({
    providers,
    provider,
    onProviderChange,
    models,
    modelId,
    onModelChange,
    onRefresh,
    isRefreshing,
}) => {
    const t = useTranslations('mail.ai')
    const tCommon = useTranslations('common')

    const modelOptions = models.map((model) => ({ value: model.modelId, label: model.displayName }))

    return (
        <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-background'>
            {providers.length > 1 && (
                <AiProviderMenu providers={providers} value={provider} onChange={onProviderChange} className='border-e border-border' />
            )}
            <Combobox
                options={modelOptions}
                value={modelId ?? ''}
                onChange={onModelChange}
                size='bar-sm'
                placeholder={t('modelPlaceholder')}
                searchPlaceholder={t('modelSearch')}
                ariaLabel={t('modelPlaceholder')}
                disabled={modelOptions.length === 0}
                className='w-auto min-w-0 flex-1'
            />
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={t('refreshModels')}
                className='w-9 border-s border-border'
                disabled={isRefreshing}
                onClick={onRefresh}>
                {isRefreshing ? <Spinner className='size-3.5' label={tCommon('loading')} /> : <RotateCw aria-hidden='true' />}
            </Button>
        </div>
    )
}
