'use client'

import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { AiProvider, AiProviderName } from '@entities/ai/ai.type'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

export type AiProviderMenuProps = {
    providers: readonly AiProvider[]
    value: AiProviderName
    onChange: (provider: AiProviderName) => void
    className?: string
}

export const AiProviderMenu: FC<AiProviderMenuProps> = ({ providers, value, onChange, className }) => {
    const t = useTranslations('mail.ai')

    const currentName = providers.find(({ provider }) => provider === value)?.displayName ?? value
    const options = providers.map(({ provider, displayName }) => ({
        value: provider,
        label: <span className='truncate leading-normal'>{displayName}</span>,
    }))

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant='ghost'
                    size='bar-sm'
                    aria-label={t('providerCurrent', { name: currentName })}
                    className={cn('max-w-40 min-w-0 justify-between gap-1', className)}>
                    <span className='truncate leading-normal'>{currentName}</span>
                    <ChevronDown aria-hidden='true' className='size-3 text-muted-foreground' />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start'>
                <DropdownMenuLabel>{t('provider')}</DropdownMenuLabel>
                <RadioMenuGroup value={value} options={options} onChange={onChange} />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
