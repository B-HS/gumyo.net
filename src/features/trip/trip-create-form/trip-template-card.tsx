'use client'

import { Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { CardDescription, CardTitle } from '@sharpening/core/components/card'
import { BusyButton } from '@shared/ui/busy-button'

export type TripTemplateCardProps = {
    title: string
    description: string
    highlights: readonly string[]
    isPending: boolean
    isDisabled: boolean
    onCreate: () => void
}

export const TripTemplateCard: FC<TripTemplateCardProps> = ({ title, description, highlights, isPending, isDisabled, onCreate }) => {
    const t = useTranslations('trips')

    return (
        <div className='flex flex-1 flex-col gap-3 px-3.5 py-4'>
            <div className='flex flex-col gap-1'>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </div>
            <ul className='flex flex-wrap gap-x-2 gap-y-1 font-mono text-2xs text-muted-foreground tabular-nums'>
                {highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                ))}
            </ul>
            <BusyButton
                className='mt-auto self-end'
                variant='outline'
                icon={<Sparkles aria-hidden='true' />}
                isBusy={isPending}
                busyLabel={t('list.creating')}
                disabled={isDisabled}
                onClick={onCreate}>
                {t('create.templateTitle')}
            </BusyButton>
        </div>
    )
}
