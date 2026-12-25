import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripBookingDetail } from '@entities/trip/trip/trip.type'
import { TripPrintUrl } from '@features/trip/trip-print/trip-print-url'

export type TripPrintBookingProps = { booking: TripBookingDetail; isChecked: boolean }

export const TripPrintBooking: FC<TripPrintBookingProps> = ({ booking, isChecked }) => {
    const t = useTranslations('tripPrint')

    return (
        <article className='trip-print-card flex flex-col gap-1.5 border border-foreground/15'>
            <div className='flex items-start justify-between gap-2'>
                <h3 className='text-xs leading-snug font-medium break-keep'>{booking.title}</h3>
                {isChecked && <span className='shrink-0 font-mono text-3xs text-foreground/55'>{t('done')}</span>}
            </div>
            <p className='font-mono text-[10px] text-foreground/65 tabular-nums'>
                {booking.whenLabel}
                {booking.whenLabel && ' · '}
                {t(`priority.${booking.priority}`)}
            </p>
            {booking.planStatus && (
                <p className='text-[10px] leading-relaxed'>
                    {t('status')}: {booking.planStatus}
                </p>
            )}
            {booking.actionNote && <p className='text-[10px] leading-relaxed break-keep'>{booking.actionNote}</p>}
            {booking.linkUrl && (
                <p className='text-[10px]'>
                    {booking.linkLabel ?? t('bookingLink')}: <TripPrintUrl url={booking.linkUrl} />
                </p>
            )}
            {booking.attachments.length > 0 && (
                <ul className='flex flex-col gap-1 text-[10px]'>
                    {booking.attachments.map((attachment) => (
                        <li key={attachment.id}>
                            {attachment.label ?? t('attachment')}: <TripPrintUrl url={attachment.url} />
                        </li>
                    ))}
                </ul>
            )}
        </article>
    )
}
