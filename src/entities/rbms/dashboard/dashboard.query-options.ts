import { queryOptions } from '@tanstack/react-query'
import {
    dashboardCalendarSchema,
    dashboardCoursesSchema,
    dashboardOverviewSchema,
    dashboardReplaysSchema,
    dashboardRivalsSchema,
    dashboardTableProgressSchema,
} from '@entities/rbms/dashboard/dashboard.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

const DASHBOARD_API_PATH = '/fe/me/dashboard'

export const dashboardOverviewQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.OVERVIEW,
        queryFn: () => request(`${DASHBOARD_API_PATH}/overview`, createApiDataSchema(dashboardOverviewSchema)),
    })

export const dashboardCalendarQueryOptions = (days: number, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.CALENDAR(days),
        queryFn: () => request(`${DASHBOARD_API_PATH}/calendar`, createApiDataSchema(dashboardCalendarSchema), { days }),
    })

export const dashboardTableProgressQueryOptions = (tableId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.TABLE_PROGRESS(tableId),
        queryFn: () =>
            request(`${DASHBOARD_API_PATH}/tables/${encodeURIComponent(tableId)}/progress`, createApiDataSchema(dashboardTableProgressSchema)),
    })

export const dashboardCoursesQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.COURSES,
        queryFn: () => request(`${DASHBOARD_API_PATH}/courses`, createApiDataSchema(dashboardCoursesSchema)),
    })

export const dashboardRivalsQueryOptions = (limit: number, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.RIVALS(limit),
        queryFn: () => request(`${DASHBOARD_API_PATH}/rivals`, createApiDataSchema(dashboardRivalsSchema), { limit }),
    })

export const dashboardReplaysQueryOptions = (limit: number, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.DASHBOARD.REPLAYS(limit),
        queryFn: () => request(`${DASHBOARD_API_PATH}/replays`, createApiDataSchema(dashboardReplaysSchema), { limit }),
    })
