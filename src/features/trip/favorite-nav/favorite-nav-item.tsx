'use client'

import { Star } from 'lucide-react'
import type { FC } from 'react'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { SidebarNavLink } from '@features/app-shell/sidebar-nav-link'
import { Link } from '@shared/i18n/navigation'
import { isNavItemActive } from '@shared/lib/nav-active'
import { TRIPS_PATH } from '@shared/trip/constants/route'

type FavoriteNavItemProps = { trip: Pick<TripSummary, 'id' | 'title' | 'destinations'>; activePath: string }

export const FavoriteNavItem: FC<FavoriteNavItemProps> = ({ trip, activePath }) => {
    const href = `${TRIPS_PATH}/${trip.id}`
    const countryCode = trip.destinations[0]?.countryCode

    return (
        <SidebarNavLink
            href={href}
            label={trip.title}
            icon={countryCode ? <span className='w-4 text-center font-mono text-2xs'>{countryCode}</span> : <Star />}
            isActive={isNavItemActive(activePath, { href, shouldMatchPrefix: true })}
            linkComponent={Link}
        />
    )
}
