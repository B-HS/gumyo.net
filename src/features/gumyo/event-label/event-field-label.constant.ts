import type { CalendarEventFieldLabels } from '@features/calendar-event-form/calendar-event-fields'
import { EVENT_COLOR_LABEL } from '@shared/constants/event-color'

export const EVENT_FIELD_LABEL = {
    title: '제목',
    description: '설명',
    location: '장소',
    allDay: '종일',
    startDate: '시작',
    endDate: '종료',
    startTime: '시작',
    endTime: '종료',
    hour: '{time} 시',
    minute: '{time} 분',
    group: '그룹',
    noGroup: '그룹 없음',
    color: '색',
    colors: EVENT_COLOR_LABEL,
} as const satisfies CalendarEventFieldLabels
