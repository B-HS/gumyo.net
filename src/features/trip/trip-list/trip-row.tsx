'use client'

import { Star } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { TripDestinations } from '@features/trip/trip-list/trip-destinations'
import { TRIP_ROW_GRID_CLASS } from '@features/trip/trip-list/trip-row-grid.constant'
import { TripRowMenu } from '@features/trip/trip-list/trip-row-menu'
import { TRIP_STATUS_TEXT_CLASS } from '@features/trip/trip-list/trip-status.constant'
import { countDaysUntil, deriveTripStatus } from '@features/trip/trip-list/trip-summary.derive'
import { Link } from '@shared/i18n/navigation'
import { formatDateOnlyRange } from '@shared/lib/date-only'
import { countryName } from '@shared/trip/constants/countries'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { formatTripDateRange } from '@shared/trip/lib/format-trip-date'
import { formatTripLength } from '@shared/trip/lib/trip-length'
import { resolveTripRouteLabel } from '@shared/trip/lib/trip-route-label'
import { LIST_ROW_LINK_CLASS, LIST_ROW_LINK_TITLE_SEPARATOR } from '@shared/ui/list-row-link.constant'

export type TripRowProps = {
    trip: TripSummary
    /** `null` until the browser knows its own date. */
    today: string | null
    onDelete: () => void
    onToggleFavorite: () => void
}

const EMPTY_ROUTE = '-'
const TEXT_SEPARATOR = ' · '

export const TripRow: FC<TripRowProps> = ({ trip, today, onDelete, onToggleFavorite }) => {
    const locale = useLocale()
    const t = useTranslations('trips')
    const { id, title, eyebrow, startDate, endDate, destination, destinations, isFavorite, role, scheduleCount, bookingCount } = trip
    const lengthLabel = formatTripLength({ startDate, endDate, nights: trip.customNights, days: trip.customDays }, locale)
    const meta = t('card.meta', { scheduleCount, bookingCount, lengthLabel })
    const routeLabel = resolveTripRouteLabel(trip.flights)
    const status = deriveTripStatus(trip, today)
    const destinationNames = destinations.map(({ countryCode, city }) => city ?? countryName(countryCode, locale)).join(TEXT_SEPARATOR) || destination

    return (
        <article
            className={cn(
                TRIP_ROW_GRID_CLASS,
                'relative h-14 border-b border-border bg-card transition-colors duration-150 ease-standard hover:bg-[color-mix(in_oklab,var(--sp-muted)_45%,var(--sp-card))]',
            )}>
            <Button
                type='button'
                variant='ghost'
                size='bar-icon'
                aria-pressed={isFavorite}
                aria-label={t(isFavorite ? 'card.favoriteRemove' : 'card.favoriteAdd')}
                onClick={onToggleFavorite}
                className='relative z-10 self-stretch text-muted-foreground hover:text-foreground aria-pressed:text-foreground'>
                <Star aria-hidden='true' className={cn(isFavorite && 'fill-current')} />
            </Button>
            <div className='flex min-w-0 flex-col gap-0.5 pe-3 @min-[64rem]/trips:pe-4'>
                <h2 className='flex min-w-0 text-sm leading-snug font-semibold text-foreground'>
                    <Link
                        href={`${TRIPS_PATH}/${id}`}
                        title={[title, destinationNames, meta].join(LIST_ROW_LINK_TITLE_SEPARATOR)}
                        className={cn('min-w-0 truncate', LIST_ROW_LINK_CLASS)}>
                        {title}
                    </Link>
                </h2>
                <p className='hidden truncate text-2xs leading-normal text-muted-foreground @min-[64rem]/trips:block'>
                    {eyebrow ? `${eyebrow}${TEXT_SEPARATOR}` : null}
                    <TripDestinations destination={destination} destinations={destinations} />
                </p>
                <p className='truncate text-2xs leading-normal text-muted-foreground @min-[64rem]/trips:hidden'>
                    <span className='font-mono tabular-nums'>{formatDateOnlyRange(trip)}</span>
                    {TEXT_SEPARATOR}
                    <TripDestinations destination={destination} destinations={destinations} />
                </p>
            </div>
            <div className='hidden min-w-0 flex-col gap-0.5 pe-4 @min-[64rem]/trips:flex'>
                <p className='truncate font-mono text-xs leading-normal tabular-nums'>{formatTripDateRange(trip, locale)}</p>
                <p className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>{meta}</p>
            </div>
            <p
                className={cn(
                    'hidden truncate pe-4 font-mono text-xs leading-normal @min-[64rem]/trips:block',
                    routeLabel === null && 'text-muted-foreground',
                )}>
                {routeLabel ?? EMPTY_ROUTE}
            </p>
            <div className='flex items-center gap-1.5 pe-1 text-2xs whitespace-nowrap @min-[64rem]/trips:pe-0 @min-[64rem]/trips:text-xs'>
                {status === null ? null : (
                    <span className={TRIP_STATUS_TEXT_CLASS[status]}>{t(`status.${status}`, { days: countDaysUntil(startDate, today) })}</span>
                )}
                <Badge variant='outline' className='hidden @min-[64rem]/trips:inline-flex'>
                    {t(`roles.${role}`)}
                </Badge>
            </div>
            <TripRowMenu trip={trip} onDelete={onDelete} />
        </article>
    )
}
