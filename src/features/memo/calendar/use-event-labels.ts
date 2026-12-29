'use client'

import { useTranslations } from 'next-intl'
import type { CalendarEventFieldLabels } from '@features/calendar-event-form/calendar-event-fields'

/** The words of the form of an event. */
export const useEventLabels = (): CalendarEventFieldLabels => {
    const t = useTranslations('memo')

    return {
        title: t('event.field.title'),
        description: t('event.field.description'),
        location: t('event.field.location'),
        allDay: t('event.field.allDay'),
        startDate: t('event.field.startDate'),
        endDate: t('event.field.endDate'),
        startTime: t('event.field.startTime'),
        endTime: t('event.field.endTime'),
        hour: t('event.field.hour', { time: '{time}' }),
        minute: t('event.field.minute', { time: '{time}' }),
        group: t('event.field.group'),
        noGroup: t('event.field.noGroup'),
        color: t('event.field.color'),
        colors: {
            'bg-red-500': t('event.color.red'),
            'bg-orange-500': t('event.color.orange'),
            'bg-amber-500': t('event.color.amber'),
            'bg-green-500': t('event.color.green'),
            'bg-emerald-500': t('event.color.emerald'),
            'bg-blue-500': t('event.color.blue'),
            'bg-indigo-500': t('event.color.indigo'),
            'bg-purple-500': t('event.color.purple'),
            'bg-pink-500': t('event.color.pink'),
        },
    }
}
