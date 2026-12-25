import type { CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { resolveGroupColor } from '@shared/constants/event-color'

/** The color of the event wins over the color of its group. */
export const getOccurrenceColor = (event: CalendarOccurrence | undefined | null, groups: readonly CalendarGroup[]) =>
    resolveGroupColor(event?.color ?? groups.find(({ id }) => id === event?.groupId)?.color)
