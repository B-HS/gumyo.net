import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import { TripPrintAppendix } from '@features/trip/trip-print/trip-print-appendix'
import { TripPrintInfoSection } from '@features/trip/trip-print/trip-print-info-section'

export type TripPrintInfoProps = { trip: PublicTrip }

export const TripPrintInfo: FC<TripPrintInfoProps> = ({ trip }) => {
    const t = useTranslations('tripPrint')

    return (
        <TripPrintAppendix page='info' eyebrow={t('appendix')} title={t('infoTitle')}>
            <div className='flex flex-col gap-3'>
                {trip.infoSections.map((section) => (
                    <TripPrintInfoSection key={section.id} section={section} days={trip.days} />
                ))}
            </div>
        </TripPrintAppendix>
    )
}
