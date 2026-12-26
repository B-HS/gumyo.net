import { commentListSchema, postLikeSchema, reportPageSchema } from '@entities/trip/community/community.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { PAGE_PARAM } from '@shared/trip/constants/community'

const POSTS_API_PATH = '/api/posts'
const REPORTS_API_PATH = '/api/admin/reports'

export const fetchComments = async (postId: string) =>
    clientFetch(`${POSTS_API_PATH}/${encodeURIComponent(postId)}/comments`, createApiDataSchema(commentListSchema))

export const fetchPostLike = async (postId: string) =>
    clientFetch(`${POSTS_API_PATH}/${encodeURIComponent(postId)}/like`, createApiDataSchema(postLikeSchema))

/** Reads the open reports. A page past the end comes back as the last page, so show `pagination.page` and not the requested one. */
export const fetchOpenReports = async (page: number) =>
    clientFetch(`${REPORTS_API_PATH}?${PAGE_PARAM}=${page}`, createApiDataSchema(reportPageSchema))
