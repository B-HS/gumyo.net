'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TRIP_STATUS_TONES, type TripStatusTone } from '@/features/trips/trip-status'
import { CellButton } from '@/shared/ui/cell-button'

type TripStatusFilterProps = {
    value: TripStatusTone | null
    onChange: (value: TripStatusTone | null) => void
}

export const TripStatusFilter: FC<TripStatusFilterProps> = ({ value, onChange }) => {
    const t = useTranslations('trips.list.filter')

    return (
        <div role='group' aria-label={t('aria')} className='flex items-stretch gap-px bg-seam'>
            <CellButton aria-pressed={value === null} onClick={() => onChange(null)}>
                {t('all')}
            </CellButton>
            {TRIP_STATUS_TONES.map((tone) => (
                <CellButton key={tone} aria-pressed={value === tone} onClick={() => onChange(tone)}>
                    {t(tone)}
                </CellButton>
            ))}
        </div>
    )
}
