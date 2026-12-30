'use client'

import { BotMessageSquare, ExternalLink, Settings } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { AI_CONNECTION_URL } from '@shared/constants/ai-connection-url'
import { EmptyState } from '@shared/ui/empty-state'

export type AiUnavailableProps = {
    variant: 'no-provider' | 'no-model'
}

const MESSAGE_KEYS = {
    'no-provider': { title: 'noProviderTitle', description: 'noProviderDescription' },
    'no-model': { title: 'noModelTitle', description: 'noModelDescription' },
} as const

/** Takes the place of the conversation while there is no AI to ask, with a way to the settings of the connections. */
export const AiUnavailable: FC<AiUnavailableProps> = ({ variant }) => {
    const t = useTranslations('mail.ai')
    const { title, description } = MESSAGE_KEYS[variant]

    return (
        <EmptyState
            className='bg-background'
            icon={<BotMessageSquare />}
            title={t(title)}
            description={t(description)}
            action={
                <Button variant='outline' size='sm' asChild>
                    <a href={AI_CONNECTION_URL} target='_blank' rel='noopener noreferrer'>
                        <Settings aria-hidden='true' />
                        {t('openSettings')}
                        <ExternalLink aria-hidden='true' className='size-3 text-muted-foreground' />
                    </a>
                </Button>
            }
        />
    )
}
