import { z } from 'zod'
import { tripSummaryListApiSchema } from '@entities/trip/trip/trip-favorite.api'
import type { TripDetail, TripLikeState, TripMembersView } from '@entities/trip/trip/trip.type'
import { countSchema, createApiDataSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { BOOKING_PRIORITIES, FLIGHT_DIRECTIONS, INFO_BLOCK_KINDS, MEMBER_ROLES, SCHEDULE_KIND_COLOR_TOKENS } from '@shared/trip/constants/trip'
import { UPLOAD_ATTACHMENT_KINDS } from '@shared/trip/constants/upload'

const TRIPS_PATH = '/api/trips'

const nullableText = z.string().nullable()

const orderedRowSchema = z.object({ id: z.string(), sortOrder: z.number().int() })
const tripRowSchema = orderedRowSchema.extend({ tripId: z.string() })
const dayRowSchema = orderedRowSchema.extend({ dayId: z.string() })

const daySchema = z.object({
    id: z.string(),
    tripId: z.string(),
    dayIndex: z.number().int(),
    date: z.string(),
    shortLabel: z.string(),
    title: z.string(),
    subtitle: nullableText,
    overview: nullableText,
    planHeadline: nullableText,
    planNote: nullableText,
    closingHeadline: nullableText,
    closingNote: nullableText,
    morningSummary: nullableText,
    afternoonSummary: nullableText,
    eveningSummary: nullableText,
    facts: z.array(dayRowSchema.extend({ label: z.string(), value: z.string() })),
    routes: z.array(
        dayRowSchema.extend({
            origin: z.string(),
            destination: z.string(),
            minutes: z.number().int(),
            pathText: nullableText,
            formula: nullableText,
        }),
    ),
    scheduleItems: z.array(
        dayRowSchema.extend({
            timeLabel: z.string(),
            title: z.string(),
            kindId: z.string(),
            note: nullableText,
            bufferNote: nullableText,
            mapQuery: nullableText,
        }),
    ),
    notes: z.array(dayRowSchema.extend({ leading: nullableText, linkLabel: nullableText, linkUrl: nullableText, trailing: nullableText })),
})

const bookingSchema = tripRowSchema.extend({
    title: z.string(),
    whenLabel: nullableText,
    priority: z.enum(BOOKING_PRIORITIES),
    linkLabel: nullableText,
    linkUrl: nullableText,
    actionNote: nullableText,
    planStatus: nullableText,
    attachments: z.array(
        orderedRowSchema.extend({
            bookingId: z.string(),
            kind: z.enum(UPLOAD_ATTACHMENT_KINDS),
            url: z.string(),
            label: nullableText,
            uploadId: nullableText,
            createdBy: nullableText,
        }),
    ),
})

const infoSectionSchema = tripRowSchema.extend({
    title: z.string(),
    isDefaultOpen: z.boolean(),
    blocks: z.array(
        orderedRowSchema.extend({
            sectionId: z.string(),
            kind: z.enum(INFO_BLOCK_KINDS),
            emphasis: nullableText,
            text: nullableText,
            linkLabel: nullableText,
            linkUrl: nullableText,
        }),
    ),
})

const tripDetailSchema = z.object({
    id: z.string(),
    ownerId: z.string(),
    title: z.string(),
    eyebrow: nullableText,
    destination: z.string(),
    departureAirportCode: nullableText,
    startDate: z.string(),
    endDate: z.string(),
    customNights: z.number().nullable(),
    customDays: z.number().nullable(),
    periodNote: nullableText,
    disclaimer: nullableText,
    verifiedOn: nullableText,
    bufferPolicy: nullableText,
    bookingNote: nullableText,
    footerNote: nullableText,
    sidebarNote: nullableText,
    shareSlug: nullableText,
    isPublic: z.boolean(),
    likeCount: countSchema,
    revision: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
    viewerRole: z.enum(MEMBER_ROLES).nullable(),
    owner: z.object({ id: z.string(), name: z.string(), username: nullableText, image: nullableText }),
    destinations: z.array(
        tripRowSchema.extend({ countryCode: z.string(), city: nullableText, createdAt: isoDateStringSchema.transform((value) => new Date(value)) }),
    ),
    flights: z.array(
        tripRowSchema.extend({
            direction: z.enum(FLIGHT_DIRECTIONS),
            label: z.string(),
            departCode: z.string(),
            departTime: z.string(),
            departTerminal: nullableText,
            arriveCode: z.string(),
            arriveTime: z.string(),
            arriveTerminal: nullableText,
            flightNumber: nullableText,
            note: nullableText,
        }),
    ),
    lodgings: z.array(
        tripRowSchema.extend({
            name: z.string(),
            nameLocal: nullableText,
            address: nullableText,
            accessNote: nullableText,
            checkIn: nullableText,
            checkOut: nullableText,
            url: nullableText,
            note: nullableText,
        }),
    ),
    sidebarLinks: z.array(tripRowSchema.extend({ label: z.string(), url: z.string(), description: nullableText })),
    scheduleKinds: z.array(
        tripRowSchema.extend({
            key: z.string(),
            label: z.string(),
            legendLabel: z.string(),
            colorToken: z.enum(SCHEDULE_KIND_COLOR_TOKENS),
            bufferLabel: nullableText,
        }),
    ),
    days: z.array(daySchema),
    bookings: z.array(bookingSchema),
    infoSections: z.array(infoSectionSchema),
}) satisfies z.ZodType<TripDetail>

const tripMembersSchema = z.object({
    members: z.array(
        z.object({
            userId: z.string(),
            name: z.string(),
            email: z.string(),
            username: nullableText,
            image: nullableText,
            role: z.enum(MEMBER_ROLES),
        }),
    ),
    invites: z.array(z.object({ id: z.string(), email: z.string(), role: z.enum(MEMBER_ROLES), createdAt: isoDateStringSchema })),
}) satisfies z.ZodType<TripMembersView>

const tripLikeSchema = z.object({ count: countSchema, liked: z.boolean() }) satisfies z.ZodType<TripLikeState>

const createTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const fetchTripList = async () => clientFetch(TRIPS_PATH, tripSummaryListApiSchema)

export const fetchTripDetail = async (tripId: string) => clientFetch(createTripPath(tripId), createApiDataSchema(tripDetailSchema))

export const fetchTripMembers = async (tripId: string) => clientFetch(`${createTripPath(tripId)}/members`, createApiDataSchema(tripMembersSchema))

export const fetchTripLike = async (tripId: string) => clientFetch(`${createTripPath(tripId)}/like`, createApiDataSchema(tripLikeSchema))
