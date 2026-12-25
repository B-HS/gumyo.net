import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripFlight } from '@entities/trip/trip/trip.type'

export type TripPrintFlightProps = { flight: TripFlight }

export const TripPrintFlight: FC<TripPrintFlightProps> = ({ flight }) => {
    const t = useTranslations('tripPrint')

    return (
        <article className='trip-print-card flex flex-col gap-2 border border-foreground/15'>
            <div className='flex items-baseline justify-between gap-3'>
                <div className='flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1'>
                    <strong className='text-xs font-semibold break-keep'>{flight.label}</strong>
                    <span className='font-mono text-3xs tracking-wide text-foreground/55 uppercase'>{t(`flightDirection.${flight.direction}`)}</span>
                </div>
                {flight.flightNumber && <span className='shrink-0 font-mono text-[10px] text-foreground/60 tabular-nums'>{flight.flightNumber}</span>}
            </div>
            <div className='grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2'>
                <div className='min-w-0'>
                    <strong className='block font-mono text-base font-medium tabular-nums'>{flight.departCode}</strong>
                    <span className='block text-[10px] text-foreground/60'>
                        {flight.departTerminal ? `${t('terminal')} ${flight.departTerminal}` : t('terminalUnknown')}
                    </span>
                    <time className='mt-1 block font-mono text-xs tabular-nums'>{flight.departTime}</time>
                </div>
                <span aria-hidden className='text-foreground/35'>
                    →
                </span>
                <div className='min-w-0 text-right'>
                    <strong className='block font-mono text-base font-medium tabular-nums'>{flight.arriveCode}</strong>
                    <span className='block text-[10px] text-foreground/60'>
                        {flight.arriveTerminal ? `${t('terminal')} ${flight.arriveTerminal}` : t('terminalUnknown')}
                    </span>
                    <time className='mt-1 block font-mono text-xs tabular-nums'>{flight.arriveTime}</time>
                </div>
            </div>
            {flight.note && <p className='text-[10px] leading-relaxed text-foreground/65'>{flight.note}</p>}
        </article>
    )
}
