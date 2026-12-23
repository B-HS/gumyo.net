'use client'

import { RotateCcwIcon, TriangleAlertIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'

type TripErrorStateProps = {
    isRetrying: boolean
    onRetry: () => void
}

export const TripErrorState: FC<TripErrorStateProps> = ({ isRetrying, onRetry }) => {
    const t = useTranslations('trips.error')
    return (
        <Empty
            icon={<TriangleAlertIcon className='text-destructive' aria-hidden />}
            title={t('title')}
            description={t('description')}
            action={
                <Button variant='outline' size='sm' disabled={isRetrying} onClick={onRetry}>
                    <RotateCcwIcon aria-hidden />
                    {isRetrying ? t('retrying') : t('retry')}
                </Button>
            }
        />
    )
}
