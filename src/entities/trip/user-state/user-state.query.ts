'use client'

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { resetDayChecksAction, toggleBookingCheckAction, toggleScheduleCheckAction } from '@entities/trip/user-state/user-state.action'
import { fetchTripUserState, saveDayMemo } from '@entities/trip/user-state/user-state.api'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { type ActionResult, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { optimisticMutationOptions } from '@shared/query/optimistic-mutation'
import { translateError } from '@shared/trip/lib/translate-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

type UserStateMutation<Input> = {
    tripId: string
    /** Rejects when the change was not saved. */
    save: (input: Input) => Promise<unknown>
    update: (previous: TripUserState, input: Input) => TripUserState
    successMessage?: string
}

const toggleId = (ids: string[], id: string, checked: boolean) => (checked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id))

const runCheckAction = async (action: () => Promise<ActionResult<unknown>>) => unwrapActionResult(await runServerAction(action))

const useUserStateMutation = <Input>({ tripId, save, update, successMessage }: UserStateMutation<Input>) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    return useMutation({
        ...optimisticMutationOptions<TripUserState, Input>({
            queryClient,
            queryKey: TRIP_QUERY_KEY.USER_STATE.TRIP(tripId),
            mutationFn: save,
            update,
            onError: (error) => toast.error(translateError(t, error)),
        }),
        scope: { id: `trip-user-state-${tripId}` },
        onSuccess: () => {
            if (successMessage !== undefined) toast.success(successMessage)
        },
    })
}

const userStateQueryOptions = (tripId: string) =>
    queryOptions({ queryKey: TRIP_QUERY_KEY.USER_STATE.TRIP(tripId), queryFn: () => fetchTripUserState(tripId) })

/** Asks for nothing while `tripId` is empty, which is how a shared trip without a member is shown. */
export const useTripUserState = (tripId: string) => useQuery({ ...userStateQueryOptions(tripId), enabled: tripId.length > 0 })

export const useToggleScheduleCheck = (tripId: string) =>
    useUserStateMutation({
        tripId,
        save: ({ itemId, checked }: { itemId: string; checked: boolean }) => runCheckAction(() => toggleScheduleCheckAction(tripId, itemId, checked)),
        update: (previous, { itemId, checked }) => ({ ...previous, scheduleCheckedIds: toggleId(previous.scheduleCheckedIds, itemId, checked) }),
    })

export const useToggleBookingCheck = (tripId: string) =>
    useUserStateMutation({
        tripId,
        save: ({ bookingId, checked }: { bookingId: string; checked: boolean }) =>
            runCheckAction(() => toggleBookingCheckAction(tripId, bookingId, checked)),
        update: (previous, { bookingId, checked }) => ({ ...previous, bookingCheckedIds: toggleId(previous.bookingCheckedIds, bookingId, checked) }),
    })

/** `scheduleItemIds` are the items of the day. They are cleared on the screen before the server answers. */
export const useResetDayChecks = (tripId: string) => {
    const t = useTranslations()
    return useUserStateMutation({
        tripId,
        save: ({ dayId }: { dayId: string; scheduleItemIds: string[] }) => runCheckAction(() => resetDayChecksAction(tripId, dayId)),
        update: (previous, { scheduleItemIds }) => ({
            ...previous,
            scheduleCheckedIds: previous.scheduleCheckedIds.filter((id) => !scheduleItemIds.includes(id)),
        }),
        successMessage: t('toasts.dayChecksReset'),
    })
}

export const useSaveDayMemo = (tripId: string) =>
    useUserStateMutation({
        tripId,
        save: ({ dayId, content }: { dayId: string; content: string }) => saveDayMemo(tripId, dayId, content),
        update: (previous, { dayId, content }) => ({ ...previous, memos: { ...previous.memos, [dayId]: content } }),
    })
