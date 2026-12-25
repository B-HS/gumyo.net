import { Heart } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import type { PublicTripCard as PublicTripCardItem } from '@entities/trip/trip/trip.type'
import { PostAuthor } from '@features/trip/post-author/post-author'
import { Link } from '@shared/i18n/navigation'
import { formatDateOnlyRange } from '@shared/lib/date-only'
import { countryName } from '@shared/trip/constants/countries'
import { formatTripWeekdayRange } from '@shared/trip/lib/format-trip-date'
import { formatTripLength } from '@shared/trip/lib/trip-length'
import { resolveTripRouteLabel } from '@shared/trip/lib/trip-route-label'
import { IconCount } from '@shared/ui/icon-count'
import { LIST_ROW_LINK_CLASS } from '@shared/ui/list-row-link.constant'

export type PublicTripCardProps = {
    trip: PublicTripCardItem
    headingTag?: 'h2' | 'h3'
}

const CITY_SEPARATOR = ', '
const FACT_CLASS = 'text-2xs whitespace-nowrap'

export const PublicTripCard: FC<PublicTripCardProps> = ({ trip, headingTag: HeadingTag = 'h3' }) => {
    const { title, eyebrow, destination, destinations, startDate, endDate, customNights, customDays, flights, owner, likeCount, shareSlug } = trip
    const t = useTranslations('community')
    const locale = useLocale()
    const countryCodes = [...new Set(destinations.map(({ countryCode }) => countryCode))]
    const hasCity = destinations.some(({ city }) => city !== null)
    const cities = destinations.map(({ city, countryCode }) => city ?? countryName(countryCode, locale)).join(CITY_SEPARATOR)
    const routeLabel = resolveTripRouteLabel(flights)

    return (
        <li className='flex min-w-0'>
            <article
                data-slot='public-trip-card'
                className='flex min-w-0 flex-1 flex-col bg-card transition-colors duration-150 ease-standard hover:bg-[color-mix(in_oklab,var(--sp-muted)_35%,var(--sp-card))]'>
                <div className='relative flex flex-1 flex-col gap-2 p-4'>
                    <div className='flex items-center justify-between gap-2'>
                        <div className='flex min-w-0 items-center gap-2 overflow-hidden'>
                            {countryCodes.map((countryCode) => (
                                <Badge key={countryCode} variant='secondary' className='shrink-0 font-mono'>
                                    {countryCode}
                                </Badge>
                            ))}
                            {eyebrow === null ? null : (
                                <span className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>{eyebrow}</span>
                            )}
                        </div>
                        <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                            {formatTripLength({ startDate, endDate, nights: customNights, days: customDays }, locale)}
                        </span>
                    </div>
                    <HeadingTag className='line-clamp-2 text-sm leading-snug font-semibold text-foreground'>
                        <Link href={`/s/${encodeURIComponent(shareSlug)}`} className={LIST_ROW_LINK_CLASS}>
                            {title}
                        </Link>
                    </HeadingTag>
                    <dl className='line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
                        <div className='inline'>
                            <dt className='sr-only'>{t('tripCard.destination')}</dt>
                            <dd className='inline'>{hasCity ? cities : destination}</dd>
                        </div>
                        <div className='inline'>
                            <span aria-hidden='true'> · </span>
                            <dt className='sr-only'>{t('tripCard.period')}</dt>
                            <dd className={cn('inline', FACT_CLASS)}>
                                <span className='font-mono tabular-nums'>{formatDateOnlyRange({ startDate, endDate })}</span> (
                                {formatTripWeekdayRange({ startDate, endDate }, locale)})
                            </dd>
                        </div>
                        {routeLabel === null ? null : (
                            <div className='inline'>
                                <span aria-hidden='true'> · </span>
                                <dt className='sr-only'>{t('tripCard.route')}</dt>
                                <dd className={cn('inline font-mono', FACT_CLASS)}>{routeLabel}</dd>
                            </div>
                        )}
                    </dl>
                </div>
                <footer className='flex items-center justify-between gap-2 border-t border-border bg-muted/20 px-4 py-2 text-2xs text-muted-foreground'>
                    <PostAuthor author={owner} />
                    <IconCount label={t('counts.like')} value={likeCount} icon={<Heart />} />
                </footer>
            </article>
        </li>
    )
}
