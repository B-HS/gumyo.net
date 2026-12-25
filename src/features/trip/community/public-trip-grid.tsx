import type { FC } from 'react'
import type { PublicTripCard as PublicTripCardItem } from '@entities/trip/trip/trip.type'
import { PublicTripCard, type PublicTripCardProps } from '@features/trip/community/public-trip-card'
import { EmptyState, type EmptyStateProps } from '@shared/ui/empty-state'
import { LineGrid } from '@shared/ui/line-grid'

export type PublicTripGridProps = Pick<PublicTripCardProps, 'headingTag'> & {
    trips: readonly PublicTripCardItem[]
    /** Shown without trips. The size is `section` unless given. */
    empty: Omit<EmptyStateProps, 'className'>
    label?: string
    labelledBy?: string
}

export const PublicTripGrid: FC<PublicTripGridProps> = ({ trips, empty, label, labelledBy, headingTag }) => {
    if (trips.length === 0) return <EmptyState size='section' {...empty} />

    return (
        <LineGrid
            aria-label={label}
            aria-labelledby={labelledBy}
            frameClassName='@container/trip-grid border-b border-border'
            className='@min-[48rem]/trip-grid:grid-cols-2 @min-[64rem]/trip-grid:grid-cols-3 @min-[88rem]/trip-grid:grid-cols-4 @min-[128rem]/trip-grid:grid-cols-5'>
            {trips.map((trip) => (
                <PublicTripCard key={trip.id} trip={trip} headingTag={headingTag} />
            ))}
        </LineGrid>
    )
}
