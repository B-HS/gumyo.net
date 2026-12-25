import type { FC } from 'react'
import type { PublicTripGridProps } from '@features/trip/community/public-trip-grid'
import { PublicTripLine } from '@features/trip/community/public-trip-line'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList, type RowListProps } from '@shared/ui/row-list'

export type PublicTripLinesProps = Pick<PublicTripGridProps, 'trips' | 'empty'> &
    Pick<RowListProps, 'label' | 'labelledBy' | 'hasClosingLine' | 'className'>

export const PublicTripLines: FC<PublicTripLinesProps> = ({ trips, empty, ...listProps }) => {
    if (trips.length === 0) return <EmptyState size='section' {...empty} />

    return (
        <RowList {...listProps}>
            {trips.map((trip) => (
                <PublicTripLine key={trip.id} trip={trip} />
            ))}
        </RowList>
    )
}
