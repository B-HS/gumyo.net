import { z } from 'zod'
import type { CommentView, PostAuthor, PostLikeState, ReportPage, ReportTargetState, ReportView } from '@entities/trip/community/community.type'
import { countSchema, createApiDataSchema, isoDateStringSchema, paginationSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { PAGE_PARAM, REPORT_KINDS, REPORT_REASONS, REPORT_STATUSES } from '@shared/trip/constants/community'

const POSTS_API_PATH = '/api/posts'
const REPORTS_API_PATH = '/api/admin/reports'
const REPORT_TARGET_STATES = ['visible', 'deleted', 'withdrawn', 'missing'] as const satisfies readonly ReportTargetState[]

const authorSchema = z.object({
    id: z.string(),
    name: z.string(),
    username: z.string().nullable(),
    image: z.string().nullable(),
}) satisfies z.ZodType<PostAuthor>

const commentSchema = z.object({
    id: z.string(),
    postId: z.string(),
    parentId: z.string().nullable(),
    isAccepted: z.boolean(),
    author: authorSchema,
    body: z.string().nullable(),
    isDeleted: z.boolean(),
    createdAt: isoDateStringSchema,
}) satisfies z.ZodType<CommentView>

const postLikeSchema = z.object({ count: countSchema, liked: z.boolean() }) satisfies z.ZodType<PostLikeState>

const reportSchema = z.object({
    id: z.string(),
    kind: z.enum(REPORT_KINDS),
    targetId: z.string(),
    reason: z.enum(REPORT_REASONS),
    memo: z.string().nullable(),
    status: z.enum(REPORT_STATUSES),
    reporter: authorSchema,
    targetState: z.enum(REPORT_TARGET_STATES),
    targetLabel: z.string().nullable(),
    targetHref: z.string().nullable(),
    createdAt: isoDateStringSchema,
}) satisfies z.ZodType<ReportView>

const reportPageSchema = z.object({ data: z.array(reportSchema), pagination: paginationSchema }) satisfies z.ZodType<ReportPage>

export const fetchComments = async (postId: string) =>
    clientFetch(`${POSTS_API_PATH}/${encodeURIComponent(postId)}/comments`, createApiDataSchema(z.array(commentSchema)))

export const fetchPostLike = async (postId: string) =>
    clientFetch(`${POSTS_API_PATH}/${encodeURIComponent(postId)}/like`, createApiDataSchema(postLikeSchema))

/** Reads the open reports. A page past the end comes back as the last page, so show `pagination.page` and not the requested one. */
export const fetchOpenReports = async (page: number) =>
    clientFetch(`${REPORTS_API_PATH}?${PAGE_PARAM}=${page}`, createApiDataSchema(reportPageSchema))
