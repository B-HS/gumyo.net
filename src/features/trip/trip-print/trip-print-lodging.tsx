import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripLodging } from '@entities/trip/trip/trip.type'
import { TripPrintUrl } from '@features/trip/trip-print/trip-print-url'

export type TripPrintLodgingProps = { lodging: TripLodging }

export const TripPrintLodging: FC<TripPrintLodgingProps> = ({ lodging }) => {
    const t = useTranslations('tripPrint')

    return (
        <article className='trip-print-card flex flex-col gap-1.5 border border-foreground/15'>
            <strong className='text-xs font-semibold break-keep'>{lodging.name}</strong>
            {lodging.nameLocal && <span className='text-[10px] text-foreground/60'>{lodging.nameLocal}</span>}
            {lodging.address && <p className='text-[10px] leading-relaxed break-keep'>{lodging.address}</p>}
            {(lodging.checkIn || lodging.checkOut) && (
                <p className='font-mono text-[10px] text-foreground/65 tabular-nums'>
                    {lodging.checkIn && `${t('checkIn')} ${lodging.checkIn}`}
                    {lodging.checkIn && lodging.checkOut && ' · '}
                    {lodging.checkOut && `${t('checkOut')} ${lodging.checkOut}`}
                </p>
            )}
            {lodging.accessNote && <p className='text-[10px] leading-relaxed text-foreground/65'>{lodging.accessNote}</p>}
            {lodging.note && <p className='text-[10px] leading-relaxed text-foreground/65'>{lodging.note}</p>}
            {lodging.url && (
                <div className='text-[10px]'>
                    <TripPrintUrl url={lodging.url} />
                </div>
            )}
        </article>
    )
}
