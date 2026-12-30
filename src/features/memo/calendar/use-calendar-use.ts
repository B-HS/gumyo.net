'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { readCalendarUse } from '@entities/memo/calendar/calendar-use'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const STALE_MS = 5 * 60_000

/** Whether the events of the calendar are among the memos, and where their clocks are. Without them the clocks are those of the browser. */
export const useCalendarUse = () => {
    const { calendar } = useMemoStore()
    const queryClient = useQueryClient()
    const { changeSettings } = useMemoSettings()

    const { data, isPending } = useQuery({
        queryKey: MEMO_QUERY_KEY.CALENDAR_USE,
        queryFn: async ({ signal }) => {
            try {
                const use = await readCalendarUse(signal)
                await calendar.update((kept) => ({ ...kept, use }))
                return use
            } catch (error) {
                const kept = await calendar.read()
                if (kept?.use == null) throw error
                return kept.use
            }
        },
        networkMode: 'always',
        refetchOnReconnect: 'always',
        staleTime: STALE_MS,
        retry: false,
    })

    const choose = async (showsCalendar: boolean) => {
        await changeSettings({ showsCalendar })
        await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.CALENDAR })
    }

    const state = data?.state ?? null
    const isOn = state === 'on'
    return {
        /** `null` until the hub has answered. */
        state,
        isOn,
        isPending,
        timeZone: isOn && data !== undefined ? data.timeZone : getLocalTimeZone(),
        choose,
    }
}
