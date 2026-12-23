import { HeartIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTripCardProps } from '@/features/community/public-trip-card'
import { Link } from '@/i18n/navigation'
import { formatTripDateRange } from '@/shared/lib/trip-date-range'
import { formatTripLength } from '@/shared/lib/trip-length'

export const PublicTripLine: FC<PublicTripCardProps> = ({ trip }) => {
    const locale = useLocale()
    const t = useTranslations('community.counts')

    return (
        <article className='relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 bg-card px-3 py-2.5 transition-colors focus-within:bg-accent hover:bg-accent'>
            <Link className='min-w-0 outline-none before:absolute before:inset-0 before:content-[""]' href={`/s/${trip.shareSlug}`}>
                <h3 className='truncate text-sm font-medium'>{trip.title}</h3>
            </Link>
            <span className='flex items-center gap-1 font-mono text-2xs text-muted-foreground tabular-nums'>
                <HeartIcon className='size-3' aria-hidden />
                <span className='sr-only'>{t('like')}</span>
                {trip.likeCount}
            </span>
            <p className='col-span-2 truncate text-2xs text-muted-foreground'>
                {trip.destination} · {formatTripDateRange(trip, locale)} ·{' '}
                {formatTripLength({ startDate: trip.startDate, endDate: trip.endDate, nights: trip.customNights, days: trip.customDays }, locale)}
            </p>
        </article>
    )
}
