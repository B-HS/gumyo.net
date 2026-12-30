import type { CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { resolveGroupColor } from '@shared/constants/event-color'

type ColoredEvent = Pick<CalendarOccurrence, 'groupId'> & { color?: string | null }

/** The color of an event wins over the color of its group. */
export const getEventColor = (event: ColoredEvent | null | undefined, groups: readonly CalendarGroup[]) =>
    resolveGroupColor(event?.color ?? groups.find(({ id }) => id === event?.groupId)?.color)
