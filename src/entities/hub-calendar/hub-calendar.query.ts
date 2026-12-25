import { type QueryKey, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import {
    createEvent,
    createGroup,
    createSubscription,
    type DateRange,
    deleteEvent,
    deleteGroup,
    getEvent,
    getEvents,
    getGroups,
    getSubscription,
    regenerateIcsToken,
    regenerateToken,
    updateEvent,
    updateGroup,
} from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarEvent, CalendarEventChanges, CalendarGroup } from '@entities/hub-calendar/hub-calendar.type'
import { COMMON_ERROR_MESSAGE, getErrorMessage } from '@shared/api/api-error'
import type { HubRequest } from '@shared/api/client-fetch'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { QUERY_KEY } from '@shared/query/query-key'

type CalendarMutation<Input, Output, Cached> = {
    queryKey: QueryKey
    relatedQueryKeys?: readonly QueryKey[]
    mutationFn: (input: Input) => Promise<Output>
    update?: (cached: Cached, input: Input) => Cached
    successMessage?: string
    failureMessage: string
}

const DEFAULT_ERROR_MESSAGE = '잠시 후 다시 시도하세요.'

/**
 * Turns a failed calendar request into a sentence for the visitor. A failure that carries only a code gives a general sentence, so the code is never shown.
 */
export const getCalendarErrorMessage = (error: unknown) => {
    if (error instanceof z.ZodError) return error.issues[0]?.message ?? DEFAULT_ERROR_MESSAGE
    return getErrorMessage(error, COMMON_ERROR_MESSAGE, DEFAULT_ERROR_MESSAGE)
}

const showFailure = (failureMessage: string, error: Error) => toast.error(`${failureMessage}: ${getCalendarErrorMessage(error)}`)

export const calendarEventsQueryOptions = (range: DateRange, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE(range.startDate, range.endDate),
        queryFn: () => getEvents(range, request),
    })

export const calendarEventQueryOptions = (id: string) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.DETAIL(id),
        queryFn: () => getEvent(id),
    })

export const calendarGroupsQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        queryFn: () => getGroups(request),
    })

export const calendarSubscriptionQueryOptions = () =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        queryFn: getSubscription,
    })

export const useCalendarEvents = (range: DateRange) => useQuery(calendarEventsQueryOptions(range))

export const useCalendarEvent = (id: string) => useQuery(calendarEventQueryOptions(id))

export const useCalendarGroups = () => useQuery(calendarGroupsQueryOptions())

export const useCalendarSubscription = () => useQuery(calendarSubscriptionQueryOptions())

/** Reads the subscription and creates one when the visitor has none. */
export const useOrCreateCalendarSubscription = () =>
    useQuery({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        queryFn: async () => (await getSubscription()) ?? (await createSubscription()),
    })

const useCalendarMutation = <Input = void, Output = unknown, Cached = never>({
    queryKey,
    relatedQueryKeys = [],
    mutationFn,
    update,
    successMessage,
    failureMessage,
}: CalendarMutation<Input, Output, Cached>) => {
    const queryClient = useQueryClient()
    const { onMutate, onSettled } = optimisticMutationOptions<Cached, Input>({ queryClient, queryKey, mutationFn, update: (cached) => cached })

    return useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        networkMode: 'always',
        onMutate: async (input, context) => {
            const snapshot = await onMutate?.(input, context)
            if (update) queryClient.setQueriesData<Cached>({ queryKey }, (cached) => (cached === undefined ? undefined : update(cached, input)))
            return snapshot
        },
        onSuccess: () => {
            if (successMessage) toast.success(successMessage)
        },
        onError: (error, _input, snapshot) => {
            if (update) snapshot?.restore()
            showFailure(failureMessage, error)
        },
        onSettled: (...result) => {
            onSettled?.(...result)
            relatedQueryKeys.forEach((relatedQueryKey) => queryClient.invalidateQueries({ queryKey: relatedQueryKey }))
        },
    })
}

const EVENT_QUERY_KEYS = {
    queryKey: QUERY_KEY.HUB_CALENDAR.EVENTS.ALL,
    relatedQueryKeys: [QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.ALL],
}

const applyEventChanges = (event: CalendarEvent, { startDate, endDate, startTime, endTime, isAllDay, ...details }: CalendarEventChanges) => {
    const updated = { ...event, ...details }
    if (startDate === undefined || event.rrule !== undefined) return updated

    return {
        ...updated,
        startDate,
        endDate,
        startTime: isAllDay ? undefined : (startTime ?? event.startTime),
        endTime: isAllDay ? undefined : (endTime ?? event.endTime),
        isAllDay,
    }
}

export const useCreateEvent = () =>
    useCalendarMutation({ ...EVENT_QUERY_KEYS, mutationFn: createEvent, successMessage: '일정이 생성되었습니다.', failureMessage: '일정 생성 실패' })

/**
 * Saves the changes and shows them before the hub answers. New dates of a recurring event appear only after the refetch, because its occurrences share one `id`.
 */
export const useUpdateEvent = () =>
    useCalendarMutation({
        ...EVENT_QUERY_KEYS,
        mutationFn: ({ id, changes }: { id: string; changes: CalendarEventChanges }) => updateEvent(id, changes),
        update: (events: CalendarEvent[], { id, changes }) => events.map((event) => (event.id === id ? applyEventChanges(event, changes) : event)),
        failureMessage: '일정 수정 실패',
    })

export const useDeleteEvent = () =>
    useCalendarMutation({
        ...EVENT_QUERY_KEYS,
        mutationFn: deleteEvent,
        update: (events: CalendarEvent[], id) => events.filter((event) => event.id !== id),
        successMessage: '일정이 삭제되었습니다.',
        failureMessage: '일정 삭제 실패',
    })

export const useCreateGroup = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        mutationFn: createGroup,
        successMessage: '그룹이 생성되었습니다.',
        failureMessage: '그룹 생성 실패',
    })

/** Saves the changes and shows them before the hub answers. */
export const useUpdateGroup = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        mutationFn: ({ id, changes }: { id: string; changes: Parameters<typeof updateGroup>[1] }) => updateGroup(id, changes),
        update: (groups: CalendarGroup[], { id, changes }) => groups.map((group) => (group.id === id ? { ...group, ...changes } : group)),
        failureMessage: '그룹 수정 실패',
    })

export const useDeleteGroup = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        mutationFn: deleteGroup,
        successMessage: '그룹이 삭제되었습니다.',
        failureMessage: '그룹 삭제 실패',
    })

export const useCreateSubscription = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        mutationFn: createSubscription,
        successMessage: '구독이 생성되었습니다.',
        failureMessage: '구독 생성 실패',
    })

export const useRegenerateToken = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        mutationFn: regenerateToken,
        successMessage: 'CalDAV 토큰이 재생성되었습니다.',
        failureMessage: '토큰 재생성 실패',
    })

export const useRegenerateIcsToken = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        mutationFn: regenerateIcsToken,
        successMessage: 'ICS 토큰이 재생성되었습니다.',
        failureMessage: '토큰 재생성 실패',
    })
