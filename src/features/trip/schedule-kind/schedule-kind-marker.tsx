import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SCHEDULE_KIND_SWATCH_CLASS } from '@features/trip/schedule-kind/schedule-kind.constant'
import type { ScheduleKindColorToken } from '@shared/trip/constants/trip'

export type ScheduleKindMarkerProps = {
    colorToken: ScheduleKindColorToken
    className?: string
}

export const ScheduleKindMarker: FC<ScheduleKindMarkerProps> = ({ colorToken, className }) => (
    <span
        data-slot='schedule-kind-marker'
        aria-hidden='true'
        className={cn('block size-2 shrink-0 rounded-none', SCHEDULE_KIND_SWATCH_CLASS[colorToken], className)}
    />
)
