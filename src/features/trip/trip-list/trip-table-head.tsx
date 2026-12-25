import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { TRIP_ROW_GRID_CLASS } from '@features/trip/trip-list/trip-row-grid.constant'

export const TripTableHead: FC = () => {
    const t = useTranslations('trips.card')

    return (
        <div
            aria-hidden='true'
            className={cn(
                TRIP_ROW_GRID_CLASS,
                'hidden h-8 border-b border-border bg-muted/45 text-2xs font-medium tracking-[0.025em] text-muted-foreground @min-[64rem]/trips:grid',
            )}>
            <span className='col-start-2'>{t('trip')}</span>
            <span>{t('period')}</span>
            <span>{t('route')}</span>
            <span>{t('status')}</span>
        </div>
    )
}
