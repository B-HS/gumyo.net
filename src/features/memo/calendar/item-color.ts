import type { CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { resolveGroupColor } from '@shared/constants/event-color'

/** The color of an event wins over the one of its group. */
export const getEventColor = (event: { color?: string | null; groupId: string | null }, groups: readonly CalendarGroup[]) =>
    resolveGroupColor(event.color ?? groups.find(({ id }) => id === event.groupId)?.color)
