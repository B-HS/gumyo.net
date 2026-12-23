import type { FC } from 'react'
import type { PublicTripGridProps } from '@/features/community/public-trip-grid'
import { PublicTripLine } from '@/features/community/public-trip-line'

export const PublicTripLines: FC<Omit<PublicTripGridProps, 'className'>> = ({ trips, emptyLabel }) => {
    if (trips.length === 0) return <p className='bg-card p-6 text-center text-xs text-muted-foreground'>{emptyLabel}</p>

    return (
        <ul className='flex flex-col gap-px bg-seam'>
            {trips.map((trip) => (
                <li key={trip.id}>
                    <PublicTripLine trip={trip} />
                </li>
            ))}
        </ul>
    )
}
