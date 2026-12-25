import type { FC } from 'react'
import type { TripScheduleKind } from '@entities/trip/trip/trip.type'
import { ScheduleKindMarker } from '@features/trip/schedule-kind/schedule-kind-marker'

export type TripLegendProps = {
    kinds: readonly TripScheduleKind[]
}

export const TripLegend: FC<TripLegendProps> = ({ kinds }) => (
    <div className='flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-card px-3 py-2 text-2xs text-muted-foreground'>
        {kinds.map((kind) => (
            <span key={kind.id} className='inline-flex items-center gap-1.5'>
                <ScheduleKindMarker colorToken={kind.colorToken} />
                {kind.legendLabel}
            </span>
        ))}
    </div>
)
