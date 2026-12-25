import { infiniteQueryOptions, type QueryKey, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import {
    type CalendarEventListQuery,
    createEvent,
    createGroup,
    createSubscription,
    type DateRange,
    deleteEvent,
    deleteGroup,
    getEvent,
    getEventList,
    getEvents,
    getGroups,
    getSubscription,
    regenerateIcsToken,
    regenerateToken,
    updateEvent,
    updateGroup,
} from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarEventChanges, CalendarGroup, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { type OccurrenceTarget, VALIDATION_MESSAGE } from '@entities/hub-calendar/hub-calendar.validate'
import { COMMON_ERROR_MESSAGE, getErrorMessage, isApiError } from '@shared/api/api-error'
import type { HubRequest } from '@shared/api/client-fetch'
import { addDaysToDateOnly, countDaysBetweenDateOnly } from '@shared/lib/date-only'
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
const FIRST_PAGE = 1

const CALENDAR_ERROR_MESSAGE = {
    ...COMMON_ERROR_MESSAGE,
    CALENDAR_GROUP_HAS_EVENTS: '일정이 있는 그룹입니다. 옮길 그룹을 고르세요.',
}

const REFUSED_FIELD_MESSAGE = new Map([
    ['scope', '이 반복 규칙은 한 번에 다른 날로 옮길 수 없습니다. 이 일정만 옮기세요.'],
    ['occurrenceDate', '이미 바뀐 일정입니다. 다시 불러온 뒤 시도하세요.'],
    ['endDate', VALIDATION_MESSAGE.endDateBeforeStartDate],
])

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string() })) })

const findRefusedFieldMessage = (error: unknown) => {
    const refused = refusedFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    return refused.data?.fields.map(({ path }) => REFUSED_FIELD_MESSAGE.get(path)).find((message) => message !== undefined)
}

/**
 * Turns a failed calendar request into a sentence for the visitor. A failure that carries only a code gives a general sentence, so the code is never shown.
 */
export const getCalendarErrorMessage = (error: unknown) => {
    if (error instanceof z.ZodError) return error.issues[0]?.message ?? DEFAULT_ERROR_MESSAGE
    return findRefusedFieldMessage(error) ?? getErrorMessage(error, CALENDAR_ERROR_MESSAGE, DEFAULT_ERROR_MESSAGE)
}

const showFailure = (failureMessage: string, error: Error) => toast.error(`${failureMessage}: ${getCalendarErrorMessage(error)}`)

export const calendarEventsQueryOptions = (range: DateRange, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.EVENTS.RANGE(range.startDate, range.endDate),
        queryFn: () => getEvents(range, request),
    })

export const calendarEventListQueryOptions = (query: CalendarEventListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.LIST(query),
        queryFn: () => getEventList(query, request),
    })

/** Reads the found events page after page. */
export const calendarEventListInfiniteQueryOptions = (query: Omit<CalendarEventListQuery, 'page'>) =>
    infiniteQueryOptions({
        queryKey: [...QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.LIST(query), 'infinite'],
        queryFn: ({ pageParam }) => getEventList({ ...query, page: pageParam }),
        initialPageParam: FIRST_PAGE,
        getNextPageParam: ({ pagination: { page, totalPages } }) => (page < totalPages ? page + 1 : undefined),
    })

export const calendarEventQueryOptions = (id: string, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.DETAIL(id),
        queryFn: () => getEvent(id, request),
    })

export const calendarGroupsQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        queryFn: () => getGroups(request),
    })

export const calendarSubscriptionQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.HUB_CALENDAR.SUBSCRIPTION,
        queryFn: () => getSubscription(request),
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
        mutationKey: queryKey,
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
            relatedQueryKeys
                .filter((relatedQueryKey) => queryClient.isMutating({ mutationKey: relatedQueryKey }) === 0)
                .forEach((relatedQueryKey) => queryClient.invalidateQueries({ queryKey: relatedQueryKey }))
        },
    })
}

const EVENT_QUERY_KEYS = {
    queryKey: QUERY_KEY.HUB_CALENDAR.EVENTS.ALL,
    relatedQueryKeys: [QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.ALL, QUERY_KEY.HUB_CALENDAR.GROUPS],
}

type EventSelection = { id: string; target?: OccurrenceTarget }

const isSelected = ({ id, occurrenceDate }: CalendarOccurrence, selection: EventSelection) => {
    if (id !== selection.id) return false
    if (selection.target === undefined || selection.target.scope === 'all') return true

    const isChosen = occurrenceDate === selection.target.occurrenceDate
    return selection.target.scope === 'one' ? isChosen : isChosen || occurrenceDate > selection.target.occurrenceDate
}

const applyEventChanges = (
    event: CalendarOccurrence,
    { startDate, endDate, startTime, endTime, isAllDay, ...details }: CalendarEventChanges,
    target?: OccurrenceTarget,
) => {
    const updated = { ...event, ...details }
    if (startDate === undefined || (target === undefined && event.rrule !== undefined)) return updated

    const movedStartDate = target ? addDaysToDateOnly(event.occurrenceDate, countDaysBetweenDateOnly(target.occurrenceDate, startDate)) : startDate
    return {
        ...updated,
        startDate: movedStartDate,
        endDate: addDaysToDateOnly(movedStartDate, countDaysBetweenDateOnly(startDate, endDate)),
        startTime: isAllDay ? undefined : (startTime ?? event.startTime),
        endTime: isAllDay ? undefined : (endTime ?? event.endTime),
        isAllDay,
    }
}

export const useCreateEvent = () =>
    useCalendarMutation({ ...EVENT_QUERY_KEYS, mutationFn: createEvent, successMessage: '일정이 생성되었습니다.', failureMessage: '일정 생성 실패' })

/**
 * Saves the changes and shows them before the hub answers. With a target, new dates move every selected occurrence by as many days as the chosen one.
 * Without one, new dates of a recurring event appear only after the refetch, because its occurrences share one `id`.
 */
export const useUpdateEvent = () =>
    useCalendarMutation({
        ...EVENT_QUERY_KEYS,
        mutationFn: ({ id, changes, target }: EventSelection & { changes: CalendarEventChanges }) => updateEvent(id, changes, target),
        update: (events: CalendarOccurrence[], { changes, ...selection }) =>
            events.map((event) => (isSelected(event, selection) ? applyEventChanges(event, changes, selection.target) : event)),
        failureMessage: '일정 수정 실패',
    })

export const useDeleteEvent = () =>
    useCalendarMutation({
        ...EVENT_QUERY_KEYS,
        mutationFn: ({ id, target }: EventSelection) => deleteEvent(id, target),
        update: (events: CalendarOccurrence[], selection) => events.filter((event) => !isSelected(event, selection)),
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

/** Deletes a group and moves its events to `moveTo`, the ID of another group or `UNGROUPED`. */
export const useDeleteGroup = () =>
    useCalendarMutation({
        queryKey: QUERY_KEY.HUB_CALENDAR.GROUPS,
        relatedQueryKeys: [QUERY_KEY.HUB_CALENDAR.EVENTS.ALL, QUERY_KEY.HUB_CALENDAR.SOURCE_EVENTS.ALL],
        mutationFn: ({ id, moveTo }: { id: string; moveTo?: string }) => deleteGroup(id, moveTo),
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
