import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { BOOKING_PRIORITIES, FLIGHT_DIRECTIONS, INFO_BLOCK_KINDS, MEMBER_ROLES, SCHEDULE_KIND_COLOR_TOKENS } from '@shared/trip/constants/trip'
import { UPLOAD_ATTACHMENT_KINDS } from '@shared/trip/constants/upload'

const nullableText = z.string().nullable()

/** Whoever owns or wrote something, as everybody sees them. */
export const publicUserSchema = z.object({ id: z.string(), name: z.string(), username: nullableText, image: nullableText })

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

export const publicTripSchema = z.object({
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
    owner: publicUserSchema,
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
})

export const tripDetailSchema = publicTripSchema.extend({ viewerRole: z.enum(MEMBER_ROLES).nullable() })

export const tripMembersSchema = z.object({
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
})

export const tripLikeSchema = z.object({ count: countSchema, liked: z.boolean() })

const tripRouteSchema = z.object({
    destinations: z.array(z.object({ countryCode: z.string(), city: nullableText })),
    flights: z.array(z.object({ direction: z.enum(FLIGHT_DIRECTIONS), departCode: z.string(), arriveCode: z.string() })),
})

const tripSummarySchema = tripRouteSchema.extend({
    id: z.string(),
    title: z.string(),
    eyebrow: z.string().nullable(),
    destination: z.string(),
    departureAirportCode: z.string().nullable(),
    startDate: z.string(),
    endDate: z.string(),
    customNights: z.number().nullable(),
    customDays: z.number().nullable(),
    periodNote: z.string().nullable(),
    role: z.enum(MEMBER_ROLES),
    dayCount: countSchema,
    scheduleCount: countSchema,
    bookingCount: countSchema,
    updatedAt: isoDateStringSchema,
    isFavorite: z.boolean(),
    isPublic: z.boolean(),
})

export const tripSummaryListSchema = z.array(tripSummarySchema)

export const publicTripCardSchema = tripRouteSchema.extend({
    id: z.string(),
    title: z.string(),
    eyebrow: nullableText,
    destination: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    customNights: z.number().nullable(),
    customDays: z.number().nullable(),
    periodNote: nullableText,
    shareSlug: z.string(),
    likeCount: countSchema,
    owner: publicUserSchema,
    updatedAt: isoDateStringSchema,
})

export const publicTripCardPageSchema = z.object({
    items: z.array(publicTripCardSchema),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: countSchema,
    pageCount: z.number().int(),
})

export const savedRowSchema = z.object({ id: z.string() })

export const savedListSchema = z.object({ ids: z.array(z.string()), updatedAt: isoDateStringSchema })

export const savedBookingsSchema = savedListSchema.extend({ attachmentIds: z.array(z.array(z.string())) })

export const savedInfoSectionsSchema = savedListSchema.extend({ blockIds: z.array(z.array(z.string())) })

export const savedDaySchema = savedRowSchema.extend({
    facts: z.array(savedRowSchema),
    routes: z.array(savedRowSchema),
    scheduleItems: z.array(savedRowSchema),
    notes: z.array(savedRowSchema),
})

export const savedShareSchema = z.object({ slug: z.string(), isPublic: z.boolean() })

export const savedFavoriteSchema = savedRowSchema.extend({ isFavorite: z.boolean() })

export const inviteResultSchema = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('member'), userId: z.string() }),
    z.object({ kind: z.literal('invite'), inviteId: z.string() }),
])

/** The file that a trip is exported to. It is passed on as the hub wrote it, because older content may break a rule that only new input has to follow. */
export const exportedTripSchema = z.looseObject({ title: z.string() })
