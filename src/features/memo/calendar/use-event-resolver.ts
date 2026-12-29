'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FieldErrors, Resolver } from 'react-hook-form'
import { type CalendarEventFormValues, createCalendarEventFormSchema, VALIDATION_MESSAGE } from '@entities/hub-calendar/hub-calendar.validate'

const PROBLEMS = ['titleRequired', 'invalidDate', 'invalidTime', 'endDateBeforeStartDate', 'endTimeBeforeStartTime'] as const

/** Checks the form of an event like the calendar does, and says what is wrong in the language of the app. */
export const useEventResolver = (openedWith?: CalendarEventFormValues): Resolver<CalendarEventFormValues> => {
    const t = useTranslations('memo')

    const describe = (message: string | undefined) =>
        t(`event.invalid.${PROBLEMS.find((problem) => VALIDATION_MESSAGE[problem] === message) ?? 'invalidValue'}`)

    const check: Resolver<CalendarEventFormValues> = zodResolver(createCalendarEventFormSchema(openedWith))

    return async (values, context, options) => {
        const result = await check(values, context, options)
        const errors: FieldErrors<CalendarEventFormValues> = result.errors
        if (Object.keys(errors).length === 0) return result
        const described = Object.entries(errors).map(([field, error]) => [
            field,
            { ...error, message: describe(typeof error?.message === 'string' ? error.message : undefined) },
        ])
        return { values: {}, errors: Object.fromEntries(described) }
    }
}
