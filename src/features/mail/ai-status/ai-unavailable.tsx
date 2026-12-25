'use client'

import { BotMessageSquare, ExternalLink, RotateCw, Settings } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { Spinner } from '@sharpening/core/components/spinner'
import { SITES } from '@shared/constants/site'

const AI_PROVIDER_SETTINGS_URL = `${SITES.gumyo.origin}/manage/connections/ai`

export type AiUnavailableProps = {
    variant: 'no-provider' | 'no-model'
    onRefresh?: () => void
    isRefreshing?: boolean
}

export const AiUnavailable: FC<AiUnavailableProps> = ({ variant, onRefresh, isRefreshing = false }) => {
    const t = useTranslations('mail.ai')
    const tCommon = useTranslations('common')
    const icon = <BotMessageSquare aria-hidden='true' className='size-6' />

    if (variant === 'no-provider') {
        return (
            <Empty
                className='flex-1 bg-background'
                icon={icon}
                title={t('noProviderTitle')}
                description={t('noProviderDescription')}
                action={
                    <Button variant='outline' size='sm' asChild>
                        <a href={AI_PROVIDER_SETTINGS_URL} target='_blank' rel='noopener noreferrer'>
                            <Settings aria-hidden='true' />
                            {t('openSettings')}
                            <ExternalLink aria-hidden='true' className='size-3 text-muted-foreground' />
                        </a>
                    </Button>
                }
            />
        )
    }

    return (
        <Empty
            className='flex-1 bg-background'
            icon={icon}
            title={t('noModelTitle')}
            description={t('noModelDescription')}
            action={
                <div className='flex flex-col items-center gap-3'>
                    {onRefresh && (
                        <Button variant='outline' size='sm' onClick={onRefresh} disabled={isRefreshing} aria-label={t('refreshModels')}>
                            {isRefreshing ? <Spinner className='size-3.5' label={tCommon('loading')} /> : <RotateCw aria-hidden='true' />}
                            {t('refreshModels')}
                        </Button>
                    )}
                    <Button variant='link' className='h-auto px-0' asChild>
                        <a href={AI_PROVIDER_SETTINGS_URL} target='_blank' rel='noopener noreferrer'>
                            {t('openSettings')}
                            <ExternalLink aria-hidden='true' className='size-3' />
                        </a>
                    </Button>
                </div>
            }
        />
    )
}
