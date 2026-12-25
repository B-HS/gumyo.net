import { z } from 'zod'
import { COMMUNITY_RICH_TEXT_POLICY } from '@entities/trip/community/community-rich-text-policy'
import { parseRichTextDocument } from '@shared/lib/rich-text/parse-rich-text-document'
import {
    BOARD_KEY_MAX_LENGTH,
    BOARD_KEY_PATTERN,
    COMMENT_BODY_MAX_LENGTH,
    EXPLORE_SORTS,
    PAGE_PARAM,
    POST_TITLE_MAX_LENGTH,
    REPORT_MEMO_MAX_LENGTH,
    REPORT_KINDS,
    REPORT_REASONS,
    SEARCH_QUERY_MAX_LENGTH,
    SEARCH_QUERY_PARAM,
    SORT_PARAM,
} from '@shared/trip/constants/community'
import type { MessageKey } from '@shared/trip/lib/message-key'

const FIRST_PAGE = 1
const EMPTY_SEARCH_QUERY = ''
const DEFAULT_EXPLORE_SORT = 'recent'

const ISSUE = {
    BOARD_REQUIRED: 'validation.boardRequired',
    BOARD_KEY_TOO_LONG: 'validation.boardKeyTooLong',
    BOARD_KEY_PATTERN: 'validation.boardKeyPattern',
    TITLE_REQUIRED: 'validation.titleRequired',
    TITLE_TOO_LONG: 'validation.titleTooLong',
    BODY_REQUIRED: 'validation.bodyRequired',
    BODY_INVALID: 'validation.richTextInvalid',
    COMMENT_REQUIRED: 'validation.commentRequired',
    COMMENT_TOO_LONG: 'validation.commentTooLong',
    REPORT_KIND_REQUIRED: 'validation.reportKindRequired',
    REPORT_TARGET_NOT_FOUND: 'validation.reportTargetNotFound',
    REPORT_REASON_REQUIRED: 'validation.reportReasonRequired',
    MEMO_TOO_LONG: 'validation.memoTooLong',
} as const satisfies Record<string, MessageKey>

export const boardKeySchema = z
    .string()
    .trim()
    .min(1, ISSUE.BOARD_REQUIRED)
    .max(BOARD_KEY_MAX_LENGTH, ISSUE.BOARD_KEY_TOO_LONG)
    .regex(BOARD_KEY_PATTERN, ISSUE.BOARD_KEY_PATTERN)

export const postIdSchema = z.uuid()

export const commentIdSchema = z.uuid()

export const likeFlagSchema = z.boolean()

export const pageSchema = z.coerce.number().int().min(FIRST_PAGE).catch(FIRST_PAGE)

export const postBodySchema = z.unknown().transform((input, context) => {
    const result = parseRichTextDocument(input, COMMUNITY_RICH_TEXT_POLICY)
    if (result.ok) return result.document

    context.addIssue(result.reason === 'EMPTY' ? ISSUE.BODY_REQUIRED : ISSUE.BODY_INVALID)
    return z.NEVER
})

export const postCreateSchema = z.object({
    boardKey: boardKeySchema,
    title: z.string().trim().min(1, ISSUE.TITLE_REQUIRED).max(POST_TITLE_MAX_LENGTH, ISSUE.TITLE_TOO_LONG),
    body: postBodySchema,
    tripId: z.uuid().nullable().default(null),
})

export const postUpdateSchema = postCreateSchema.omit({ boardKey: true })

export const commentCreateSchema = z.object({
    parentId: z.uuid().nullable().default(null),
    body: z.string().trim().min(1, ISSUE.COMMENT_REQUIRED).max(COMMENT_BODY_MAX_LENGTH, ISSUE.COMMENT_TOO_LONG),
})

export const postSearchSchema = z.object({
    [PAGE_PARAM]: pageSchema,
    [SEARCH_QUERY_PARAM]: z.string().trim().max(SEARCH_QUERY_MAX_LENGTH).catch(EMPTY_SEARCH_QUERY),
})

export const exploreSearchSchema = z.object({
    [PAGE_PARAM]: pageSchema,
    [SORT_PARAM]: z.enum(EXPLORE_SORTS).catch(DEFAULT_EXPLORE_SORT),
})

export const reportCreateSchema = z.object({
    kind: z.enum(REPORT_KINDS, ISSUE.REPORT_KIND_REQUIRED),
    targetId: z.uuid(ISSUE.REPORT_TARGET_NOT_FOUND),
    reason: z.enum(REPORT_REASONS, ISSUE.REPORT_REASON_REQUIRED),
    memo: z.string().trim().max(REPORT_MEMO_MAX_LENGTH, ISSUE.MEMO_TOO_LONG).nullable().default(null),
})

export type PostCreateInput = z.input<typeof postCreateSchema>
export type PostCreateValues = z.output<typeof postCreateSchema>
export type PostUpdateInput = z.input<typeof postUpdateSchema>
export type PostUpdateValues = z.output<typeof postUpdateSchema>
export type CommentCreateInput = z.input<typeof commentCreateSchema>
export type CommentCreateValues = z.output<typeof commentCreateSchema>
export type ReportCreateInput = z.input<typeof reportCreateSchema>
export type ReportCreateValues = z.output<typeof reportCreateSchema>
