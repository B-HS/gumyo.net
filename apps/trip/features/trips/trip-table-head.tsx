'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TRIP_ROW_GRID_CLASS } from '@/features/trips/trip-row-grid'
import { cn } from '@/shared/lib/utils'

export const TripTableHead: FC = () => {
    const t = useTranslations('trips.card')

    return (
        <div aria-hidden className={cn(TRIP_ROW_GRID_CLASS, 'hidden h-8 bg-background text-2xs text-muted-foreground lg:grid')}>
            <span className='col-start-2'>{t('trip')}</span>
            <span>{t('period')}</span>
            <span>{t('route')}</span>
            <span>{t('status')}</span>
        </div>
    )
}
