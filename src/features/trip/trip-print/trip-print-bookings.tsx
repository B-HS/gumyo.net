import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { TripPrintAppendix } from '@features/trip/trip-print/trip-print-appendix'
import { TripPrintBooking } from '@features/trip/trip-print/trip-print-booking'

export type TripPrintBookingsProps = { trip: PublicTrip; viewerState?: TripUserState }

export const TripPrintBookings: FC<TripPrintBookingsProps> = ({ trip, viewerState }) => {
    const t = useTranslations('tripPrint')
    const checkedIds = new Set(viewerState?.bookingCheckedIds)

    return (
        <TripPrintAppendix page='bookings' eyebrow={t('appendix')} title={t('bookingsTitle')}>
            {trip.bookingNote && <p className='trip-print-card text-xs leading-relaxed break-keep'>{trip.bookingNote}</p>}
            {viewerState && (
                <p className='font-mono text-[10px] text-foreground/60 tabular-nums'>
                    {t('bookingProgress', { checked: viewerState.bookingCheckedIds.length, total: trip.bookings.length })}
                </p>
            )}
            <div className='grid gap-px sm:grid-cols-2'>
                {trip.bookings.map((booking) => (
                    <TripPrintBooking key={booking.id} booking={booking} isChecked={checkedIds.has(booking.id)} />
                ))}
            </div>
        </TripPrintAppendix>
    )
}
