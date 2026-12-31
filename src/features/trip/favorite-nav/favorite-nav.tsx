'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useRef } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { useFavoriteTrips } from '@entities/trip/trip/trip-favorite.query'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { FavoriteNavItem } from '@features/trip/favorite-nav/favorite-nav-item'
import { LoadError } from '@shared/ui/load-error'

type FavoriteNavProps = { userId: string; activePath: string }

export const FavoriteNav: FC<FavoriteNavProps> = ({ userId, activePath }) => {
    const sectionRef = useRef<HTMLElement>(null)

    const t = useTranslations('common')
    const titleId = useId()
    const { isCollapsed } = useAppSidebar()
    const { data: trips, isError, refetch } = useFavoriteTrips(userId)

    const hasTrips = trips !== undefined && trips.length > 0
    if (isCollapsed && !hasTrips) return null

    return (
        <section ref={sectionRef} tabIndex={-1} aria-labelledby={titleId} className='flex flex-col pt-3 outline-none'>
            <Typography
                asChild
                variant='micro'
                className={cn(
                    'overflow-clip px-4 pb-1 whitespace-nowrap normal-case transition-opacity duration-180 ease-standard',
                    isCollapsed && 'opacity-0',
                )}>
                <h2 id={titleId} aria-hidden={isCollapsed || undefined}>
                    {t('nav.favorites')}
                </h2>
            </Typography>
            {hasTrips ? (
                <ul className='flex flex-col'>
                    {trips.map((trip) => (
                        <li key={trip.id}>
                            <FavoriteNavItem trip={trip} activePath={activePath} />
                        </li>
                    ))}
                </ul>
            ) : null}
            {trips?.length === 0 ? (
                <Typography variant='muted' className='px-4 py-1'>
                    {t('nav.favoritesEmpty')}
                </Typography>
            ) : null}
            {trips === undefined && isError ? (
                <LoadError title={t('nav.favoritesFailed')} retryLabel={t('actions.retry')} nextFocusRef={sectionRef} onRetry={() => refetch()} />
            ) : null}
        </section>
    )
}
