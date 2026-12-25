import { z } from 'zod'
import { isDateOnly } from '@shared/lib/date-only'
import { AIRPORT_CODES } from '@shared/trip/constants/airports'
import { COUNTRY_CODES } from '@shared/trip/constants/countries'
import {
    BOOKING_PRIORITIES,
    DEFAULT_SCHEDULE_KIND_KEY,
    DEFAULT_SCHEDULE_KINDS,
    FLIGHT_DIRECTIONS,
    INFO_BLOCK_KINDS,
    SCHEDULE_KIND_BUFFER_LABEL_MAX_LENGTH,
    SCHEDULE_KIND_COLOR_TOKENS,
    SCHEDULE_KIND_KEY_MAX_LENGTH,
    SCHEDULE_KIND_KEY_PATTERN,
    SCHEDULE_KIND_LABEL_MAX_LENGTH,
    SCHEDULE_KIND_LEGEND_LABEL_MAX_LENGTH,
    SCHEDULE_KIND_MIN_COUNT,
    TRIP_DESTINATION_CITY_MAX_LENGTH,
    TRIP_LENGTH_MAX,
    TRIP_LENGTH_MIN,
} from '@shared/trip/constants/trip'
import { UPLOAD_ATTACHMENT_KINDS } from '@shared/trip/constants/upload'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

const HTTP_URL_PATTERN = /^https?:\/\//
const DATE_ISSUE = 'validation.dateInvalid'
const LINK_URL_ISSUE = 'validation.linkUrlInvalid'
const SCHEDULE_KIND_KEY_ISSUE = 'validation.scheduleKindKeyPattern'

export const SCHEDULE_KIND_DUPLICATE_ISSUE = { message: 'validation.scheduleKindDuplicate', path: ['scheduleKinds'] }

export const SCHEDULE_KIND_REFERENCE_ISSUE = { message: 'validation.scheduleKindReference', path: ['days'] }

export const hasUniqueScheduleKindKeys = (kinds: Array<{ key: string }>) => new Set(kinds.map((kind) => kind.key)).size === kinds.length

const ATTACHMENT_URL_ISSUE = 'validation.attachmentUrlInvalid'

const optionalText = (max: number) => z.string().trim().max(max).nullable().default(null)
const linkUrl = z.url().max(500).refine(isSafeLinkUrl, LINK_URL_ISSUE)
const optionalUrl = linkUrl.nullable().default(null)
const optionalLength = z.number().int().min(TRIP_LENGTH_MIN).max(TRIP_LENGTH_MAX).nullable().default(null)

const optionalAirportCode = z
    .union([z.enum(AIRPORT_CODES), z.literal('')])
    .nullable()
    .default(null)
    .transform((value) => (value === '' ? null : value))

export const hasPairedTripLength = (value: { customNights: number | null; customDays: number | null }) =>
    (value.customNights === null) === (value.customDays === null)

export const TRIP_LENGTH_ISSUE = { message: 'validation.tripLengthPair', path: ['customDays'] }

export const tripTemplateDestinationSchema = z.object({
    countryCode: z.enum(COUNTRY_CODES),
    city: optionalText(TRIP_DESTINATION_CITY_MAX_LENGTH),
})

export const tripTemplateFlightSchema = z.object({
    direction: z.enum(FLIGHT_DIRECTIONS),
    label: z.string().trim().min(1).max(120),
    departCode: z.string().trim().min(3).max(8),
    departTime: z.string().trim().min(1).max(8),
    departTerminal: optionalText(32),
    arriveCode: z.string().trim().min(3).max(8),
    arriveTime: z.string().trim().min(1).max(8),
    arriveTerminal: optionalText(32),
    flightNumber: optionalText(32),
    note: optionalText(200),
})

export const tripTemplateLodgingSchema = z.object({
    name: z.string().trim().min(1).max(160),
    nameLocal: optionalText(160),
    address: optionalText(255),
    accessNote: optionalText(255),
    checkIn: optionalText(8),
    checkOut: optionalText(8),
    url: optionalUrl,
    note: optionalText(255),
})

export const tripTemplateSidebarLinkSchema = z.object({
    label: z.string().trim().min(1).max(80),
    url: linkUrl,
    description: optionalText(200),
})

export const tripTemplateDayFactSchema = z.object({
    label: z.string().trim().min(1).max(80),
    value: z.string().trim().min(1).max(255),
})

export const tripTemplateRouteSchema = z.object({
    origin: z.string().trim().min(1).max(120),
    destination: z.string().trim().min(1).max(120),
    minutes: z.number().int().min(0).max(10000),
    pathText: optionalText(255),
    formula: optionalText(255),
})

export const tripTemplateScheduleKindSchema = z.object({
    key: z.string().trim().min(1).max(SCHEDULE_KIND_KEY_MAX_LENGTH).regex(SCHEDULE_KIND_KEY_PATTERN, SCHEDULE_KIND_KEY_ISSUE),
    label: z.string().trim().min(1).max(SCHEDULE_KIND_LABEL_MAX_LENGTH),
    legendLabel: z.string().trim().min(1).max(SCHEDULE_KIND_LEGEND_LABEL_MAX_LENGTH),
    colorToken: z.enum(SCHEDULE_KIND_COLOR_TOKENS).default('muted'),
    bufferLabel: optionalText(SCHEDULE_KIND_BUFFER_LABEL_MAX_LENGTH),
})

export const tripTemplateScheduleItemSchema = z.object({
    timeLabel: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(200),
    kind: z.string().trim().min(1).max(SCHEDULE_KIND_KEY_MAX_LENGTH).default(DEFAULT_SCHEDULE_KIND_KEY),
    note: optionalText(300),
    bufferNote: optionalText(80),
    mapQuery: optionalText(200),
})

export const tripTemplateDayNoteSchema = z.object({
    leading: optionalText(2000),
    linkLabel: optionalText(120),
    linkUrl: optionalUrl,
    trailing: optionalText(2000),
})

const dateSchema = z.string(DATE_ISSUE).refine(isDateOnly, DATE_ISSUE)

export const tripTemplateDaySchema = z.object({
    date: dateSchema,
    shortLabel: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(120),
    subtitle: optionalText(200),
    overview: optionalText(2000),
    planHeadline: optionalText(255),
    planNote: optionalText(2000),
    closingHeadline: optionalText(255),
    closingNote: optionalText(2000),
    morningSummary: optionalText(120),
    afternoonSummary: optionalText(120),
    eveningSummary: optionalText(120),
    facts: z.array(tripTemplateDayFactSchema).max(50).default([]),
    routes: z.array(tripTemplateRouteSchema).max(100).default([]),
    scheduleItems: z.array(tripTemplateScheduleItemSchema).max(200).default([]),
    notes: z.array(tripTemplateDayNoteSchema).max(50).default([]),
})

export const tripTemplateBookingAttachmentSchema = z.object({
    kind: z.enum(UPLOAD_ATTACHMENT_KINDS).default('link'),
    url: z
        .url()
        .max(500)
        .refine((value) => HTTP_URL_PATTERN.test(value), ATTACHMENT_URL_ISSUE),
    label: optionalText(80),
})

export const tripTemplateBookingSchema = z.object({
    title: z.string().trim().min(1).max(120),
    whenLabel: optionalText(120),
    priority: z.enum(BOOKING_PRIORITIES).default('p2'),
    linkLabel: optionalText(120),
    linkUrl: optionalUrl,
    actionNote: optionalText(200),
    planStatus: optionalText(80),
    attachments: z.array(tripTemplateBookingAttachmentSchema).max(20).default([]),
})

export const tripTemplateInfoBlockSchema = z.object({
    kind: z.enum(INFO_BLOCK_KINDS).default('paragraph'),
    emphasis: optionalText(255),
    text: optionalText(4000),
    linkLabel: optionalText(120),
    linkUrl: optionalUrl,
})

export const tripTemplateInfoSectionSchema = z.object({
    title: z.string().trim().min(1).max(120),
    isDefaultOpen: z.boolean().default(false),
    blocks: z.array(tripTemplateInfoBlockSchema).max(100).default([]),
})

export const tripTemplateFieldsSchema = z.object({
    title: z.string().trim().min(1).max(120),
    eyebrow: optionalText(120),
    destination: z.string().trim().min(1).max(120),
    departureAirportCode: optionalAirportCode,
    startDate: dateSchema,
    endDate: dateSchema,
    customNights: optionalLength,
    customDays: optionalLength,
    periodNote: optionalText(200),
    disclaimer: optionalText(300),
    verifiedOn: dateSchema.nullable().default(null),
    bufferPolicy: optionalText(2000),
    bookingNote: optionalText(2000),
    footerNote: optionalText(2000),
    sidebarNote: optionalText(500),
    destinations: z.array(tripTemplateDestinationSchema).max(20).default([]),
    flights: z.array(tripTemplateFlightSchema).max(20).default([]),
    lodgings: z.array(tripTemplateLodgingSchema).max(20).default([]),
    sidebarLinks: z.array(tripTemplateSidebarLinkSchema).max(30).default([]),
    scheduleKinds: z.array(tripTemplateScheduleKindSchema).min(SCHEDULE_KIND_MIN_COUNT).max(30).default(DEFAULT_SCHEDULE_KINDS),
    days: z.array(tripTemplateDaySchema).max(100).default([]),
    bookings: z.array(tripTemplateBookingSchema).max(100).default([]),
    infoSections: z.array(tripTemplateInfoSectionSchema).max(50).default([]),
})

const hasKnownScheduleKinds = (value: { scheduleKinds: Array<{ key: string }>; days: Array<{ scheduleItems: Array<{ kind: string }> }> }) => {
    const keys = new Set(value.scheduleKinds.map((kind) => kind.key))
    return value.days.every((day) => day.scheduleItems.every((item) => keys.has(item.kind)))
}

export const tripTemplateSchema = tripTemplateFieldsSchema
    .refine(hasPairedTripLength, TRIP_LENGTH_ISSUE)
    .refine((value) => hasUniqueScheduleKindKeys(value.scheduleKinds), SCHEDULE_KIND_DUPLICATE_ISSUE)
    .refine(hasKnownScheduleKinds, SCHEDULE_KIND_REFERENCE_ISSUE)

export const parseTripTemplateJson = (text: string) => {
    try {
        const data: unknown = JSON.parse(text)
        const parsed = tripTemplateSchema.safeParse(data)
        return parsed.success ? parsed.data : null
    } catch {
        return null
    }
}

export type TripTemplate = z.infer<typeof tripTemplateSchema>
export type TripTemplateInput = z.input<typeof tripTemplateSchema>
