import { queryOptions } from '@tanstack/react-query'
import {
    getAdminCalendarEvents,
    getAdminCalendarGroups,
    getAdminCalendarSubscriptions,
    getDeletedCalendarEvents,
    setCalendarSubscriptionActive,
} from '@entities/gumyo/calendar-admin/calendar-admin.api'
import type {
    AdminCalendarEventListQuery,
    AdminCalendarGroupListQuery,
    AdminCalendarSubscriptionListQuery,
    DeletedCalendarEventListQuery,
} from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { QUERY_KEY } from '@shared/query/query-key'

export const adminCalendarEventsQueryOptions = (query: AdminCalendarEventListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.CALENDAR_EVENTS.LIST(query),
        queryFn: () => getAdminCalendarEvents(query, request),
    })

export const adminCalendarGroupsQueryOptions = (query: AdminCalendarGroupListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.CALENDAR_GROUPS.LIST(query),
        queryFn: () => getAdminCalendarGroups(query, request),
    })

export const adminCalendarSubscriptionsQueryOptions = (query: AdminCalendarSubscriptionListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.CALENDAR_SUBSCRIPTIONS.LIST(query),
        queryFn: () => getAdminCalendarSubscriptions(query, request),
    })

export const deletedCalendarEventsQueryOptions = (query: DeletedCalendarEventListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.CALENDAR_DELETED.LIST(query),
        queryFn: () => getDeletedCalendarEvents(query, request),
    })

/** Turns the addresses of a calendar off or on. The administrator may own the calendar, so the own subscription is read again too. */
export const useSetCalendarSubscriptionActive = () =>
    useToastMutation({
        mutationFn: setCalendarSubscriptionActive,
        successMessage: ({ isActive }) => (isActive ? '달력 연동을 다시 켰습니다.' : '달력 연동을 끊었습니다.'),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '달력 연동을 바꾸지 못했습니다.'),
        invalidate: [CONSOLE_QUERY_KEY.CALENDAR_SUBSCRIPTIONS.ALL, QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION],
    })
