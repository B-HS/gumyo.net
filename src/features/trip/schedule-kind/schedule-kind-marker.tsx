import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SCHEDULE_KIND_SWATCH_CLASS } from '@features/trip/schedule-kind/schedule-kind.constant'
import type { ScheduleKindColorToken } from '@shared/trip/constants/trip'
import { ColorSwatch } from '@shared/ui/color-swatch'

export type ScheduleKindMarkerProps = {
    colorToken: ScheduleKindColorToken
    className?: string
}

export const ScheduleKindMarker: FC<ScheduleKindMarkerProps> = ({ colorToken, className }) => (
    <ColorSwatch size={8} data-slot='schedule-kind-marker' className={cn(SCHEDULE_KIND_SWATCH_CLASS[colorToken], className)} />
)
