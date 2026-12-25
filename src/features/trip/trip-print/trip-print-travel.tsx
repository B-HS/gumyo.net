import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import { TripPrintAppendix } from '@features/trip/trip-print/trip-print-appendix'
import { TripPrintFlight } from '@features/trip/trip-print/trip-print-flight'
import { TripPrintLodging } from '@features/trip/trip-print/trip-print-lodging'
import { TripPrintSection } from '@features/trip/trip-print/trip-print-section'
import { TripPrintUrl } from '@features/trip/trip-print/trip-print-url'

export type TripPrintTravelProps = { trip: PublicTrip }

export const TripPrintTravel: FC<TripPrintTravelProps> = ({ trip }) => {
    const t = useTranslations('tripPrint')

    return (
        <TripPrintAppendix page='details' eyebrow={t('documentEyebrow')} title={t('travelDetails')}>
            {trip.flights.length > 0 && (
                <TripPrintSection title={t('flights')} eyebrow={t('transport')}>
                    <div className='grid gap-2 sm:grid-cols-2'>
                        {trip.flights.map((flight) => (
                            <TripPrintFlight key={flight.id} flight={flight} />
                        ))}
                    </div>
                </TripPrintSection>
            )}
            {trip.lodgings.length > 0 && (
                <TripPrintSection title={t('lodgings')} eyebrow={t('stay')}>
                    <div className='grid gap-2 sm:grid-cols-2'>
                        {trip.lodgings.map((lodging) => (
                            <TripPrintLodging key={lodging.id} lodging={lodging} />
                        ))}
                    </div>
                </TripPrintSection>
            )}
            {trip.sidebarLinks.length > 0 && (
                <TripPrintSection title={t('links')} eyebrow={t('references')}>
                    <div className='grid gap-x-4 gap-y-3 sm:grid-cols-2'>
                        {trip.sidebarLinks.map((link) => (
                            <article key={link.id} className='flex min-w-0 flex-col gap-1'>
                                <strong className='text-xs font-medium break-keep'>{link.label}</strong>
                                {link.description && <p className='text-[10px] leading-relaxed text-foreground/65'>{link.description}</p>}
                                <div className='text-[10px]'>
                                    <TripPrintUrl url={link.url} />
                                </div>
                            </article>
                        ))}
                    </div>
                </TripPrintSection>
            )}
        </TripPrintAppendix>
    )
}
