import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import { formatTripLength } from '@shared/trip/lib/trip-length'

export type TripPublicSummaryProps = {
    trip: Pick<PublicTrip, 'title' | 'destination' | 'startDate' | 'endDate' | 'customNights' | 'customDays' | 'flights'>
}

const HEADING_ID = 'public-trip-summary-heading'

export const TripPublicSummary: FC<TripPublicSummaryProps> = async ({ trip }) => {
    const { title, destination, startDate, endDate, customNights, customDays, flights } = trip
    const [locale, t] = await Promise.all([getLocale(), getTranslations('metadata.tripSummary')])
    const period = formatTripLength({ startDate, endDate, nights: customNights, days: customDays }, locale)

    return (
        <section className='flex flex-col gap-2 bg-card p-3' aria-labelledby={HEADING_ID}>
            <Typography asChild variant='h3'>
                <h2 id={HEADING_ID}>{t('heading')}</h2>
            </Typography>
            <Typography variant='doc' className='text-muted-foreground'>
                {t('description', { title, destination, startDate, endDate, period })}
            </Typography>
            <Typography asChild variant='muted'>
                <ul className='grid gap-2 sm:grid-cols-3'>
                    <li>
                        <span className='font-medium text-foreground'>{t('destination')}: </span>
                        {destination}
                    </li>
                    <li>
                        <span className='font-medium text-foreground'>{t('dates')}: </span>
                        <time dateTime={startDate}>{startDate}</time> – <time dateTime={endDate}>{endDate}</time>
                    </li>
                    <li>
                        <span className='font-medium text-foreground'>{t('flights')}: </span>
                        {flights.length}
                    </li>
                </ul>
            </Typography>
        </section>
    )
}
