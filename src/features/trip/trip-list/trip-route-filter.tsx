'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { OptionSelect } from '@shared/ui/option-select'

export type TripRouteFilterProps = {
    routes: readonly { key: string; codeLabel: string }[]
    value: string | null
    onChange: (key: string | null) => void
}

const ALL_VALUE = 'all'

/** Chooses a route of the globe without a pointer. It is not drawn while there is nothing to choose between. */
export const TripRouteFilter: FC<TripRouteFilterProps> = ({ routes, value, onChange }) => {
    const t = useTranslations('trips')
    if (routes.length < 2) return null

    return (
        <OptionSelect
            variant='bar'
            className='border-s'
            aria-label={t('card.route')}
            options={[
                { value: ALL_VALUE, label: t('list.filter.allRoutes') },
                ...routes.map(({ key, codeLabel }) => ({ value: key, label: codeLabel })),
            ]}
            value={value ?? ALL_VALUE}
            defaultOption={ALL_VALUE}
            onValueChange={(key) => onChange(key === ALL_VALUE ? null : key)}
        />
    )
}
