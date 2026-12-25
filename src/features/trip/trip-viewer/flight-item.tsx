import { PlaneIcon } from 'lucide-react'
import type { FC } from 'react'
import type { TripFlight } from '@entities/trip/trip/trip.type'

const PLACE_CLASS = 'block font-mono text-base leading-tight font-medium text-foreground tabular-nums'

export type FlightItemProps = { flight: TripFlight }

export const FlightItem: FC<FlightItemProps> = ({ flight }) => (
    <li className='flex flex-col gap-2 border-b border-border px-3.5 py-3 text-2xs text-muted-foreground last:border-b-0'>
        <p className='flex justify-between gap-2'>
            <span className='min-w-0 wrap-anywhere'>{flight.label}</span>
            {flight.flightNumber && <span className='shrink-0 font-mono'>{flight.flightNumber}</span>}
        </p>
        <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2'>
            <p>
                <strong className={PLACE_CLASS}>
                    {flight.departCode} {flight.departTime}
                </strong>
                {flight.departTerminal}
            </p>
            <PlaneIcon aria-hidden='true' className='size-4' />
            <p className='text-end'>
                <strong className={PLACE_CLASS}>
                    {flight.arriveCode} {flight.arriveTime}
                </strong>
                {flight.arriveTerminal}
            </p>
        </div>
        {flight.note && <p className='wrap-anywhere'>{flight.note}</p>}
    </li>
)
