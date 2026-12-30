import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { courseCatalogEntrySchema, courseCatalogSchema, courseMetaSchema, type CourseRankingParams } from '@entities/rbms/course/course.schema'
import { scoreRecordSchema } from '@entities/rbms/score/score.schema'
import { isNotFoundError } from '@shared/api/api-error'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const courseQueryOptions = (courseHash: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.COURSE.META(courseHash),
        queryFn: () => request(`/courses/${encodeURIComponent(courseHash)}`, courseMetaSchema),
    })

export const courseRankingQueryOptions = (courseHash: string, params: CourseRankingParams, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.COURSE.RANKING(courseHash, params),
        queryFn: () => request(`/courses/${encodeURIComponent(courseHash)}/ranking`, z.array(scoreRecordSchema), params),
    })

export const courseCatalogQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.COURSE.CATALOG,
        queryFn: () => request('/fe/courses', createApiDataSchema(courseCatalogSchema)),
    })

/** Reads the catalog entry of a course. A course that is not in the catalog, such as one that a player brought along, gives `null`. */
export const courseCatalogEntryQueryOptions = (courseHash: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.COURSE.CATALOG_ENTRY(courseHash),
        queryFn: async () => {
            try {
                return await request(`/fe/courses/${encodeURIComponent(courseHash)}/catalog`, createApiDataSchema(courseCatalogEntrySchema))
            } catch (error) {
                if (isNotFoundError(error)) return null
                throw error
            }
        },
    })
