'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { TRIP_STATUS_TONES, type TripStatusTone } from '@features/trip/trip-list/trip-status.constant'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type TripStatusFilterProps = { value: TripStatusTone | null; onChange: (value: TripStatusTone | null) => void }

const ALL_VALUE = 'all'
const FILTER_VALUES = [ALL_VALUE, ...TRIP_STATUS_TONES] as const

export const TripStatusFilter: FC<TripStatusFilterProps> = ({ value, onChange }) => {
    const t = useTranslations('trips.list.filter')

    return (
        <SegmentedControl
            variant='flush'
            aria-label={t('aria')}
            options={FILTER_VALUES.map((option) => ({ value: option, label: t(option) }))}
            value={value ?? ALL_VALUE}
            onChange={(nextValue) => onChange(nextValue === ALL_VALUE ? null : nextValue)}
        />
    )
}
