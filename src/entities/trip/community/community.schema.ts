import { z } from 'zod'
import { publicUserSchema, savedRowSchema } from '@entities/trip/trip/trip.schema'
import { countSchema, isoDateStringSchema, paginationSchema } from '@shared/api/api-envelope'
import { BOARD_KINDS, RATING_MAX, RATING_MIN, REPORT_KINDS, REPORT_REASONS, REPORT_STATUSES } from '@shared/trip/constants/community'

const ratingSchema = z.number().int().min(RATING_MIN).max(RATING_MAX)

const REPORT_TARGET_STATES = ['visible', 'deleted', 'withdrawn', 'missing'] as const

const createPageSchema = <Item extends z.ZodType>(item: Item) => z.object({ data: z.array(item), pagination: paginationSchema })

export const boardSchema = z.object({ key: z.string(), name: z.string(), kind: z.enum(BOARD_KINDS), description: z.string().nullable() })

export const postListItemSchema = z.object({
    id: z.string(),
    title: z.string(),
    excerpt: z.string(),
    tripId: z.string().nullable(),
    viewCount: countSchema,
    likeCount: countSchema,
    commentCount: countSchema,
    boardKey: z.string(),
    boardKind: z.enum(BOARD_KINDS),
    author: publicUserSchema,
    hasAcceptedComment: z.boolean(),
    /** Stars of a review. Reviews can go without, and posts of other boards never have any. */
    rating: ratingSchema.optional(),
    createdAt: isoDateStringSchema,
})

export const boardPreviewListSchema = z.array(boardSchema.extend({ posts: z.array(postListItemSchema) }))

export const postPageSchema = createPageSchema(postListItemSchema)

export const postDetailSchema = postListItemSchema.extend({
    body: z.record(z.string(), z.unknown()),
    updatedAt: isoDateStringSchema,
    board: boardSchema.pick({ key: true, name: true, kind: true }),
    trip: z.object({ id: z.string(), title: z.string(), shareSlug: z.string().nullable(), isPublic: z.boolean() }).nullable(),
})

export const commentListSchema = z.array(
    z.object({
        id: z.string(),
        postId: z.string(),
        parentId: z.string().nullable(),
        isAccepted: z.boolean(),
        author: publicUserSchema,
        body: z.string().nullable(),
        isDeleted: z.boolean(),
        createdAt: isoDateStringSchema,
        /** Only there after the author changed the text. */
        editedAt: isoDateStringSchema.optional(),
    }),
)

export const postLikeSchema = z.object({ count: countSchema, liked: z.boolean() })

export const blockedUserListSchema = z.array(publicUserSchema)

export const reportPageSchema = createPageSchema(
    z.object({
        id: z.string(),
        kind: z.enum(REPORT_KINDS),
        targetId: z.string(),
        reason: z.enum(REPORT_REASONS),
        memo: z.string().nullable(),
        status: z.enum(REPORT_STATUSES),
        reporter: publicUserSchema,
        targetState: z.enum(REPORT_TARGET_STATES),
        targetLabel: z.string().nullable(),
        targetHref: z.string().nullable(),
        createdAt: isoDateStringSchema,
        /** Missing while the report is open. */
        handledAt: isoDateStringSchema.optional(),
    }),
)

/** Posts that an administrator deleted without a report. */
export const removedPostPageSchema = createPageSchema(
    postListItemSchema.pick({ id: true, title: true, excerpt: true, boardKey: true, author: true }).extend({ removedAt: isoDateStringSchema }),
)

export const savedPostSchema = savedRowSchema.extend({ boardKey: z.string() })

export const commentPlaceSchema = savedRowSchema.extend({ postId: z.string() })

export const savedBlockSchema = z.object({ blockerId: z.string(), blockedId: z.string() })
