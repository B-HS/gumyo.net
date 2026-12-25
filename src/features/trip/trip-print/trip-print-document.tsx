import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { TripPrintAppendix } from '@features/trip/trip-print/trip-print-appendix'
import { TripPrintBookings } from '@features/trip/trip-print/trip-print-bookings'
import { TripPrintDay } from '@features/trip/trip-print/trip-print-day'
import { TripPrintInfo } from '@features/trip/trip-print/trip-print-info'
import { TripPrintSummary } from '@features/trip/trip-print/trip-print-summary'
import { TripPrintToolbar } from '@features/trip/trip-print/trip-print-toolbar'
import { TripPrintTravel } from '@features/trip/trip-print/trip-print-travel'

export type TripPrintDocumentProps = {
    trip: PublicTrip
    backHref: string
    /** Checks and memos of the signed-in member. Leave it out for a shared trip. */
    viewerState?: TripUserState
}

export const TripPrintDocument: FC<TripPrintDocumentProps> = ({ trip, backHref, viewerState }) => {
    const t = useTranslations('tripPrint')
    const hasTravel = trip.flights.length > 0 || trip.lodgings.length > 0 || trip.sidebarLinks.length > 0
    const hasBookings = trip.bookings.length > 0 || Boolean(trip.bookingNote)

    return (
        <div data-theme='light' className='trip-print-surface min-h-dvh'>
            <TripPrintToolbar backHref={backHref} />
            <main className='trip-print-canvas'>
                <TripPrintSummary trip={trip} viewerState={viewerState} />
                {hasTravel && <TripPrintTravel trip={trip} />}
                {trip.days.map((day, index) => (
                    <TripPrintDay
                        key={day.id}
                        day={day}
                        index={index}
                        dayCount={trip.days.length}
                        scheduleKinds={trip.scheduleKinds}
                        viewerState={viewerState}
                    />
                ))}
                {hasBookings && <TripPrintBookings trip={trip} viewerState={viewerState} />}
                {trip.infoSections.length > 0 && <TripPrintInfo trip={trip} />}
                {trip.footerNote && (
                    <TripPrintAppendix page='footer' eyebrow={t('appendix')} title={t('footerTitle')} className='gap-3'>
                        <p className='trip-print-card text-xs leading-relaxed break-keep whitespace-pre-line'>{trip.footerNote}</p>
                    </TripPrintAppendix>
                )}
            </main>
        </div>
    )
}
