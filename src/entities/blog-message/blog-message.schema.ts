import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, isoDateStringSchema } from '@shared/api/api-envelope'

export const MESSAGE_BODY_MAX_LENGTH = 10_000

const messageImageSchema = z.object({
    id: z.string(),
    url: z.string(),
    mimeType: z.string(),
    width: z.number().int().nullable(),
    height: z.number().int().nullable(),
})

export type MessageImage = z.infer<typeof messageImageSchema>

const messageRecordSchema = z.object({
    id: z.string(),
    userId: z.string(),
    body: z.string(),
    replyToId: z.string().nullable(),
    retweetOfId: z.string().nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
    deletedAt: isoDateStringSchema.nullable(),
    images: z.array(messageImageSchema),
    user: z.object({ id: z.string(), name: z.string(), image: z.string().nullable() }),
})

export type MessageRecord = z.infer<typeof messageRecordSchema>

const messagePageSchema = z.object({
    content: z.array(messageRecordSchema),
    totalElements: countSchema,
    totalPages: countSchema,
    prev: z.number().int().nullable(),
    next: z.number().int().nullable(),
})

export type MessagePage = z.infer<typeof messagePageSchema>

const messageTimelineSchema = z.object({
    content: z.array(messageRecordSchema),
    nextCursor: z.string().nullable(),
    totalElements: countSchema,
})

export type MessageTimeline = z.infer<typeof messageTimelineSchema>

export type MessageTimelineQuery = { cursor?: string; limit?: number }

const messageUserSchema = z.object({ userId: z.string(), userName: z.string().nullable(), userEmail: z.string().nullable() })

const adminMessageRecordSchema = messageRecordSchema.omit({ images: true, user: true }).extend({
    ...messageUserSchema.shape,
    likeCount: countSchema,
    bookmarkCount: countSchema,
    imageCount: countSchema,
})

export type AdminMessageRecord = z.infer<typeof adminMessageRecordSchema>

const messageReactionSchema = messageUserSchema.extend({ createdAt: isoDateStringSchema })

const adminMessageDetailSchema = adminMessageRecordSchema.extend({
    images: z.array(messageImageSchema),
    likes: z.array(messageReactionSchema),
    bookmarks: z.array(messageReactionSchema),
    original: messageUserSchema
        .omit({ userEmail: true })
        .extend({ id: z.string(), body: z.string(), createdAt: isoDateStringSchema, deletedAt: isoDateStringSchema.nullable() })
        .nullable(),
})

export type AdminMessageDetail = z.infer<typeof adminMessageDetailSchema>

export const messageIdSchema = z.uuid()

export const messageCreateRequestSchema = z.object({
    body: z.string().trim().min(1).max(MESSAGE_BODY_MAX_LENGTH),
    imageIds: z.array(z.uuid()),
    id: messageIdSchema.optional(),
})

export type MessageCreateRequest = z.infer<typeof messageCreateRequestSchema>

export const messagePageApiSchema = createApiDataSchema(messagePageSchema)

export const messageTimelineApiSchema = createApiDataSchema(messageTimelineSchema)

export const messageCreateApiSchema = createApiDataSchema(z.object({ id: z.string() }))

export const messageDeleteApiSchema = createApiDataSchema(z.object({ success: z.literal(true), id: z.string() }))

export const adminMessageListApiSchema = createApiPageSchema(adminMessageRecordSchema)

export const adminMessageDetailApiSchema = createApiDataSchema(adminMessageDetailSchema)

export const adminMessageDeleteApiSchema = createApiDataSchema(z.object({ id: z.string(), deletedAt: isoDateStringSchema }))

export const adminMessageRestoreApiSchema = createApiDataSchema(z.object({ id: z.string(), deletedAt: z.null() }))
