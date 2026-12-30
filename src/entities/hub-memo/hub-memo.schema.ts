import { z } from 'zod'
import { toInclusiveEndDate } from '@entities/hub-calendar/hub-calendar.type'
import { entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const text = z
    .string()
    .nullish()
    .transform((value) => value ?? null)

/** The hub ends an event without a time on the day after its last one, and the result ends on the last one. */
const eventDetailSchema = z
    .object({
        startDate: z.string(),
        endDate: z.string(),
        startTime: text,
        endTime: text,
        isAllDay: z.boolean(),
        isRecurring: z.boolean(),
        location: text,
        color: text,
        groupId: text,
    })
    .transform((detail) => ({ ...detail, endDate: detail.isAllDay ? toInclusiveEndDate(detail.startDate, detail.endDate) : detail.endDate }))

const mailDetailSchema = z.object({
    accountId: entityIdSchema,
    from: z.object({ name: text, address: z.string() }).nullable().catch(null),
    snippet: text,
    receivedAt: text,
})

const articleDetailSchema = z.object({ url: text, sourceValue: text, publishedAt: text })

const fileDetailSchema = z.object({ mimeType: z.string(), type: z.string(), sizeBytes: z.number(), folderId: text, thumbnail: text })

const postDetailSchema = z.object({ status: z.enum(['draft', 'scheduled', 'published']), publishedAt: text })

const TARGET_SHAPE = {
    event: {
        kind: z.literal('event'),
        uid: z.string(),
        /** The day on which one repetition begins. Without it all of them are meant. */
        occurrenceDate: text,
    },
    mail: { kind: z.literal('mail'), messageId: entityIdSchema },
    article: { kind: z.literal('article'), articleId: entityIdSchema },
    file: { kind: z.literal('file'), assetId: entityIdSchema },
    post: { kind: z.literal('post'), postId: entityIdSchema },
}

const CONNECTION_SHAPE = {
    id: z.string(),
    pageId: z.string(),
    /** What it was called last. */
    title: z.string(),
    createdAt: isoDateStringSchema,
}

const CONNECTED_SHAPE = { id: z.string(), page: z.object({ id: z.string(), title: z.string() }) }

/** What a page has to do with another part of the hub. Only whoever made it sees it. `detail` is `null` when the other end is gone. */
export const memoConnectionSchema = z.discriminatedUnion('kind', [
    z.object({ ...CONNECTION_SHAPE, ...TARGET_SHAPE.event, detail: eventDetailSchema.nullable() }),
    z.object({ ...CONNECTION_SHAPE, ...TARGET_SHAPE.mail, detail: mailDetailSchema.nullable() }),
    z.object({ ...CONNECTION_SHAPE, ...TARGET_SHAPE.article, detail: articleDetailSchema.nullable() }),
    z.object({ ...CONNECTION_SHAPE, ...TARGET_SHAPE.file, detail: fileDetailSchema.nullable() }),
    z.object({ ...CONNECTION_SHAPE, ...TARGET_SHAPE.post, detail: postDetailSchema.nullable() }),
])

/** A page that something is connected to, for those who look at the other end. */
export const connectedPageSchema = z.discriminatedUnion('kind', [
    z.object({ ...CONNECTED_SHAPE, ...TARGET_SHAPE.event }),
    z.object({ ...CONNECTED_SHAPE, ...TARGET_SHAPE.mail }),
    z.object({ ...CONNECTED_SHAPE, ...TARGET_SHAPE.article }),
    z.object({ ...CONNECTED_SHAPE, ...TARGET_SHAPE.file }),
    z.object({ ...CONNECTED_SHAPE, ...TARGET_SHAPE.post }),
])

/** Leaves out what the sites do not know yet. */
export const createKnownListSchema = <Item extends z.ZodType>(schema: Item) =>
    z.array(z.unknown()).transform((items) =>
        items.flatMap((item) => {
            const known = schema.safeParse(item)
            return known.success ? [known.data] : []
        }),
    )

export const foundPagesSchema = z.object({
    items: z.array(z.object({ id: z.string(), kind: z.string(), title: z.string(), updatedAt: text.catch(null) })),
})

/** The post that a page was sent to, and how many files and pictures of the page are not in it. */
/** Why a file of a memo did not get into the draft. */
export const MISSING_FILE_REASONS = ['noContent', 'tooLarge', 'unreadable'] as const

export const blogDraftSchema = z.object({
    connection: z.object({ postId: entityIdSchema }),
    missingFileCount: z.number(),
    missingFiles: z.array(z.object({ name: z.string(), reason: z.enum(MISSING_FILE_REASONS).catch('unreadable') })).default([]),
})

export type EventTarget = { kind: 'event'; uid: string; occurrenceDate: string | null }

/** What a page can be connected to. A post is connected only by sending the page to the blog. */
export type ConnectionTarget =
    EventTarget | { kind: 'mail'; messageId: number } | { kind: 'article'; articleId: number } | { kind: 'file'; assetId: number }

export type MemoConnection = z.output<typeof memoConnectionSchema>
export type ConnectionOf<Kind extends MemoConnection['kind']> = Extract<MemoConnection, { kind: Kind }>
export type ConnectedPage = z.output<typeof connectedPageSchema>
export type ConnectedPageOf<Kind extends ConnectedPage['kind']> = Extract<ConnectedPage, { kind: Kind }>
export type BlogDraft = z.output<typeof blogDraftSchema>
export type EventDetail = z.output<typeof eventDetailSchema>
export type FoundPage = z.output<typeof foundPagesSchema>['items'][number]

/** How the hub looks for the pages of something. */
export const getTargetId = (target: ConnectionTarget) => {
    if (target.kind === 'event') return target.uid
    if (target.kind === 'mail') return String(target.messageId)
    return String(target.kind === 'article' ? target.articleId : target.assetId)
}
