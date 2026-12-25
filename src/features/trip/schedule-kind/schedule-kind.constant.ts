import type { TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { ScheduleKindColorToken } from '@shared/trip/constants/trip'

export const SCHEDULE_KIND_SWATCH_CLASS = {
    'muted': 'bg-muted-foreground',
    'success': 'bg-success',
    'warning': 'bg-warning',
    'destructive': 'bg-destructive',
    'chart-1': 'bg-chart-1',
    'chart-2': 'bg-info',
    'chart-3': 'bg-chart-3',
    'chart-4': 'bg-chart-4',
    'chart-5': 'bg-chart-5',
} as const satisfies Record<ScheduleKindColorToken, string>

export const toScheduleKindMap = (kinds: readonly TripScheduleKind[]) => new Map(kinds.map((kind) => [kind.id, kind]))
