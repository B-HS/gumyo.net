import { z } from 'zod'
import { createPathIdSchema } from '@shared/api/api-envelope'
import { isDateOnly } from '@shared/lib/date-only'

export const EVENT_STATUSES = ['confirmed', 'tentative', 'cancelled'] as const

/** The fields that say when an event happens. A change to one of them is checked and sent together with the others. */
export const EVENT_PERIOD_FIELDS = ['startDate', 'endDate', 'startTime', 'endTime', 'isAllDay'] as const

/** How far a change of a recurring event reaches: one occurrence, that one and the later ones, or the whole event. */
export const RECURRENCE_SCOPES = ['one', 'following', 'all'] as const

/** The hub's word for "no group", for finding events and for moving them out of a deleted group. */
export const UNGROUPED = 'none'

const ID_MAX_LENGTH = 255
const TITLE_MAX_LENGTH = 500
const DESCRIPTION_MAX_LENGTH = 5000
const LOCATION_MAX_LENGTH = 500
const GROUP_NAME_MAX_LENGTH = 255
const COLOR_MAX_LENGTH = 50
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export const VALIDATION_MESSAGE = {
    titleRequired: '제목을 입력하세요.',
    groupNameRequired: '그룹 이름을 입력하세요.',
    invalidDate: '날짜를 올바르게 입력하세요.',
    invalidTime: '시간을 올바르게 입력하세요.',
    endDateBeforeStartDate: '종료일은 시작일과 같거나 이후여야 합니다.',
    endTimeBeforeStartTime: '종료 시간은 시작 시간보다 늦어야 합니다.',
    invalidValue: '입력값을 확인하세요.',
} as const

const createTextSchema = (maxLength: number) => z.string(VALIDATION_MESSAGE.invalidValue).trim().max(maxLength, `${maxLength}자 이하로 입력하세요.`)

const dateSchema = z.string(VALIDATION_MESSAGE.invalidDate).refine(isDateOnly, VALIDATION_MESSAGE.invalidDate)
const timeSchema = z.string(VALIDATION_MESSAGE.invalidTime).optional()
const colorSchema = createTextSchema(COLOR_MAX_LENGTH)
const isTime = (value: string | undefined): value is string => value !== undefined && TIME_PATTERN.test(value)

export const calendarIdSchema = createPathIdSchema(ID_MAX_LENGTH, VALIDATION_MESSAGE.invalidValue)

export const dateRangeSchema = z
    .object({ startDate: dateSchema, endDate: dateSchema })
    .refine(({ startDate, endDate }) => startDate <= endDate, { message: VALIDATION_MESSAGE.endDateBeforeStartDate, path: ['endDate'] })

export const occurrenceTargetSchema = z.object({
    scope: z.enum(RECURRENCE_SCOPES, VALIDATION_MESSAGE.invalidValue),
    occurrenceDate: dateSchema,
})

export type OccurrenceTarget = z.infer<typeof occurrenceTargetSchema>

export type RecurrenceScope = OccurrenceTarget['scope']

const calendarEventFieldsSchema = z.object({
    title: createTextSchema(TITLE_MAX_LENGTH).min(1, VALIDATION_MESSAGE.titleRequired),
    description: createTextSchema(DESCRIPTION_MAX_LENGTH).optional(),
    location: createTextSchema(LOCATION_MAX_LENGTH).optional(),
    isAllDay: z.boolean(VALIDATION_MESSAGE.invalidValue),
    startDate: dateSchema,
    endDate: dateSchema,
    startTime: timeSchema,
    endTime: timeSchema,
    groupId: calendarIdSchema.nullable(),
    color: colorSchema.optional(),
    status: z.enum(EVENT_STATUSES, VALIDATION_MESSAGE.invalidValue).optional(),
})

export type CalendarEventFormValues = z.infer<typeof calendarEventFieldsSchema>

type CalendarEventFormValue = CalendarEventFormValues[keyof CalendarEventFormValues]

const toComparableValue = (value: CalendarEventFormValue) => (typeof value === 'string' ? value.trim() : (value ?? ''))

/** Tells whether a field of the event form is unchanged. An empty input gives `''` where the event has no value, and the form trims its text. */
export const isSameFieldValue = (openedWith: CalendarEventFormValue, current: CalendarEventFormValue) =>
    toComparableValue(openedWith) === toComparableValue(current)

/**
 * Builds the schema of the event form. The edit form passes the values that it opened with.
 * While the dates, the times and the all-day flag are still the same, their order and the missing times are not checked, because other calendar apps can store
 * an event that ends when it starts or before it, and its title must stay editable. `toCalendarEventChanges` does not send an unchanged period either.
 * @param openedWith - default values of the edit form, left out for a new event
 */
export const createCalendarEventFormSchema = (openedWith?: Pick<CalendarEventFormValues, (typeof EVENT_PERIOD_FIELDS)[number]>) =>
    calendarEventFieldsSchema.superRefine((values, context) => {
        if (openedWith && EVENT_PERIOD_FIELDS.every((field) => isSameFieldValue(openedWith[field], values[field]))) return

        const { isAllDay, startDate, endDate, startTime, endTime } = values
        const addIssue = (field: 'startTime' | 'endDate' | 'endTime', message: string) => context.addIssue({ code: 'custom', path: [field], message })

        if (isDateOnly(startDate) && isDateOnly(endDate) && endDate < startDate) addIssue('endDate', VALIDATION_MESSAGE.endDateBeforeStartDate)
        if (isAllDay) return

        if (!isTime(startTime)) addIssue('startTime', VALIDATION_MESSAGE.invalidTime)
        if (!isTime(endTime)) addIssue('endTime', VALIDATION_MESSAGE.invalidTime)
        if (startDate === endDate && isTime(startTime) && isTime(endTime) && endTime <= startTime) {
            addIssue('endTime', VALIDATION_MESSAGE.endTimeBeforeStartTime)
        }
    })

export const calendarEventFormSchema = createCalendarEventFormSchema()

export const calendarGroupFormSchema = z.object({
    name: createTextSchema(GROUP_NAME_MAX_LENGTH).min(1, VALIDATION_MESSAGE.groupNameRequired),
    color: colorSchema.min(1, VALIDATION_MESSAGE.invalidValue),
})

export type CalendarGroupFormValues = z.infer<typeof calendarGroupFormSchema>

export const calendarGroupChangesSchema = calendarGroupFormSchema.extend({ sortOrder: z.number().int(), isVisible: z.boolean() }).partial()
