'use client'

import { type QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import {
    createTripAction,
    createTripFromTemplateAction,
    deleteDayAction,
    deleteTripAction,
    exportTripAction,
    importTripAction,
    inviteMemberAction,
    removeInviteAction,
    removeMemberAction,
    reorderDaysAction,
    saveBookingsAction,
    saveDayAction,
    saveFlightsAction,
    saveInfoSectionsAction,
    saveLodgingsAction,
    saveScheduleKindsAction,
    saveSidebarAction,
    saveTripBasicsAction,
    toggleTripLikeAction,
    updateMemberRoleAction,
    updateShareSettingsAction,
} from '@entities/trip/trip/trip.action'
import { fetchTripDetail, fetchTripLike, fetchTripList, fetchTripMembers } from '@entities/trip/trip/trip.api'
import { orderDaysByIds } from '@entities/trip/trip/trip.order'
import type { TripDetail, TripLikeState, TripSummary } from '@entities/trip/trip/trip.type'
import type {
    BookingListInput,
    DayInput,
    FlightListInput,
    InfoSectionListInput,
    LodgingListInput,
    MemberInviteInput,
    MemberRoleInput,
    ScheduleKindsSaveInput,
    ShareSettingsInput,
    SidebarInput,
    TripBasicsFormInput,
    TripCreateInput,
} from '@entities/trip/trip/trip.validate'
import { type ActionResult, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { translateError } from '@shared/trip/lib/translate-error'
import type { TripTemplateInput } from '@shared/trip/lib/trip-template'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

type TripContentMutation<Input, Output> = {
    tripId: string
    action: (input: Input, isPublic: boolean) => Promise<ActionResult<Output>>
    successMessage: string
}

const { TRIP, USER_STATE } = TRIP_QUERY_KEY
const FAVORITES_OF_ALL_USERS = [...TRIP.ALL, 'favorites']
const SUMMARY_KEYS = [TRIP.LIST, FAVORITES_OF_ALL_USERS]
const MIN_LIKE_COUNT = 0

const updateLike = (previous: TripLikeState, liked: boolean) =>
    previous.liked === liked ? previous : { count: Math.max(previous.count + (liked ? 1 : -1), MIN_LIKE_COUNT), liked }

const useTripContentMutation = <Input, Output>({ tripId, action, successMessage }: TripContentMutation<Input, Output>) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useToastMutation({
        mutationFn: async (input: Input) => unwrapActionResult(await runServerAction(() => action(input, isTripPublic(queryClient, tripId)))),
        successMessage,
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.DETAIL(tripId), ...SUMMARY_KEYS],
    })
}

export const tripListQueryOptions = () => queryOptions({ queryKey: TRIP.LIST, queryFn: fetchTripList })

export const tripDetailQueryOptions = (tripId: string) => queryOptions({ queryKey: TRIP.DETAIL(tripId), queryFn: () => fetchTripDetail(tripId) })

/** Whether a trip is public, as far as the browser knows. One that it has not read counts as public, so the shared page of it is never left behind. */
const isTripPublic = (queryClient: QueryClient, tripId: string) => queryClient.getQueryData(tripDetailQueryOptions(tripId).queryKey)?.isPublic ?? true

export const tripMembersQueryOptions = (tripId: string) => queryOptions({ queryKey: TRIP.MEMBERS(tripId), queryFn: () => fetchTripMembers(tripId) })

export const tripLikeQueryOptions = (tripId: string) => queryOptions({ queryKey: TRIP.LIKE(tripId), queryFn: () => fetchTripLike(tripId) })

export const useTripList = () => useQuery(tripListQueryOptions())

/** Asks for nothing while `tripId` is empty, because a shared trip gets its data from the page. */
export const useTripDetail = (tripId: string) => useQuery({ ...tripDetailQueryOptions(tripId), enabled: tripId.length > 0 })

export const useTripMembers = (tripId: string) => useQuery({ ...tripMembersQueryOptions(tripId), enabled: tripId.length > 0 })

export const useTripLike = (tripId: string) => useQuery({ ...tripLikeQueryOptions(tripId), enabled: tripId.length > 0 })

export const useCreateTrip = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: TripCreateInput) => unwrapActionResult(await runServerAction(() => createTripAction(input))),
        successMessage: t('toasts.tripCreated'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.LIST],
    })
}

export const useCreateTripFromTemplate = () => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (template: TripTemplateInput) => unwrapActionResult(await runServerAction(() => createTripFromTemplateAction(template))),
        successMessage: t('toasts.sampleTripCreated'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.LIST],
    })
}

export const useSaveTripBasics = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: TripBasicsFormInput, isPublic) => saveTripBasicsAction(tripId, input, isPublic),
        successMessage: t('toasts.basicsSaved'),
    })
}

export const useSaveFlights = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: FlightListInput, isPublic) => saveFlightsAction(tripId, input, isPublic),
        successMessage: t('toasts.flightsSaved'),
    })
}

export const useSaveLodgings = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: LodgingListInput, isPublic) => saveLodgingsAction(tripId, input, isPublic),
        successMessage: t('toasts.lodgingsSaved'),
    })
}

export const useSaveSidebar = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: SidebarInput, isPublic) => saveSidebarAction(tripId, input, isPublic),
        successMessage: t('toasts.sidebarSaved'),
    })
}

export const useSaveScheduleKinds = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: ScheduleKindsSaveInput, isPublic) => saveScheduleKindsAction(tripId, input, isPublic),
        successMessage: t('toasts.scheduleKindsSaved'),
    })
}

export const useSaveBookings = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: BookingListInput, isPublic) => saveBookingsAction(tripId, input, isPublic),
        successMessage: t('toasts.bookingsSaved'),
    })
}

export const useSaveInfoSections = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: InfoSectionListInput, isPublic) => saveInfoSectionsAction(tripId, input, isPublic),
        successMessage: t('toasts.infoSaved'),
    })
}

export const useSaveDay = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (input: DayInput, isPublic) => saveDayAction(tripId, input, isPublic),
        successMessage: t('toasts.daySaved'),
    })
}

export const useDeleteDay = (tripId: string) => {
    const t = useTranslations()
    return useTripContentMutation({
        tripId,
        action: (dayId: string, isPublic) => deleteDayAction(tripId, dayId, isPublic),
        successMessage: t('toasts.dayDeleted'),
    })
}

/** Moves the days before the server answers. Requests go out one by one, so the last order is the one that stays. */
export const useReorderDays = (tripId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useMutation({
        ...optimisticMutationOptions<TripDetail, string[]>({
            queryClient,
            queryKey: TRIP.DETAIL(tripId),
            mutationFn: async (dayIds) =>
                unwrapActionResult(await runServerAction(() => reorderDaysAction(tripId, dayIds, isTripPublic(queryClient, tripId)))),
            update: (previous, dayIds) => ({ ...previous, days: orderDaysByIds(previous.days, dayIds) }),
            onError: (error) => toast.error(translateError(t, error)),
        }),
        scope: { id: `trip-day-order-${tripId}` },
        onSuccess: async () => {
            await Promise.all(SUMMARY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
            toast.success(t('toasts.dayOrderSaved'))
        },
    })
}

/** Forgets what is stored about the deleted trip instead of asking for it again, because it would answer 404. */
export const useDeleteTrip = () => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useToastMutation({
        mutationFn: async ({ id, isPublic }: Pick<TripSummary, 'id' | 'isPublic'>) =>
            unwrapActionResult(await runServerAction(() => deleteTripAction(id, isPublic))),
        successMessage: t('toasts.tripDeleted'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: SUMMARY_KEYS,
        onSuccess: ({ id }) =>
            [TRIP.DETAIL(id), TRIP.MEMBERS(id), TRIP.LIKE(id), USER_STATE.TRIP(id)].forEach((queryKey) => queryClient.removeQueries({ queryKey })),
    })
}

/** Replaces the whole content of the trip. The checks and memos go with the old rows, so they are read again too. */
export const useImportTrip = (tripId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useToastMutation({
        mutationFn: async (template: TripTemplateInput) =>
            unwrapActionResult(await runServerAction(() => importTripAction(tripId, template, isTripPublic(queryClient, tripId)))),
        successMessage: t('toasts.tripImported'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.DETAIL(tripId), USER_STATE.TRIP(tripId), ...SUMMARY_KEYS],
    })
}

export const useExportTrip = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async () => unwrapActionResult(await runServerAction(() => exportTripAction(tripId))),
        toErrorMessage: (error) => translateError(t, error),
    })
}

export const useUpdateShareSettings = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: ShareSettingsInput) => unwrapActionResult(await runServerAction(() => updateShareSettingsAction(tripId, input))),
        successMessage: t('toasts.saved'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.DETAIL(tripId)],
    })
}

export const useInviteMember = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (input: MemberInviteInput) => unwrapActionResult(await runServerAction(() => inviteMemberAction(tripId, input))),
        successMessage: ({ kind }) => t(kind === 'member' ? 'toasts.memberAdded' : 'toasts.inviteSent'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.MEMBERS(tripId)],
    })
}

export const useUpdateMemberRole = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async ({ userId, role }: { userId: string; role: MemberRoleInput }) =>
            unwrapActionResult(await runServerAction(() => updateMemberRoleAction(tripId, userId, role))),
        successMessage: t('toasts.roleUpdated'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.MEMBERS(tripId)],
    })
}

export const useRemoveMember = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (userId: string) => unwrapActionResult(await runServerAction(() => removeMemberAction(tripId, userId))),
        successMessage: t('toasts.memberRemoved'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.MEMBERS(tripId)],
    })
}

export const useRemoveInvite = (tripId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: async (inviteId: string) => unwrapActionResult(await runServerAction(() => removeInviteAction(tripId, inviteId))),
        successMessage: t('toasts.inviteCanceled'),
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP.MEMBERS(tripId)],
    })
}

/** Changes the heart before the server answers. Requests go out one by one, so the last press is the one that stays. */
export const useToggleTripLike = (tripId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useMutation({
        ...optimisticMutationOptions<TripLikeState, boolean>({
            queryClient,
            queryKey: TRIP.LIKE(tripId),
            mutationFn: async (liked) => unwrapActionResult(await runServerAction(() => toggleTripLikeAction(tripId, liked))),
            update: updateLike,
            onError: (error) => toast.error(translateError(t, error)),
        }),
        scope: { id: `trip-like-${tripId}` },
    })
}
