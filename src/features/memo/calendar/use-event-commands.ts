'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { z } from 'zod'
import { createEvent, deleteEvent, updateEvent } from '@entities/hub-calendar/hub-calendar.api'
import type { CalendarEvent, CalendarEventChanges, CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import type { CalendarEventFormValues, OccurrenceTarget, RecurrenceScope } from '@entities/hub-calendar/hub-calendar.validate'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { isApiError } from '@shared/api/api-error'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { QUERY_KEY } from '@shared/query/query-key'

const refusalSchema = z.object({ fields: z.array(z.object({ path: z.string() })) })
const REFUSED_FIELDS = ['scope', 'occurrenceDate', 'endDate'] as const

/** Only one that repeats has to say which of its times is meant. */
export const createTarget = ({ rrule, occurrenceDate }: CalendarOccurrence, scope: RecurrenceScope): OccurrenceTarget | undefined =>
    rrule === undefined ? undefined : { scope, occurrenceDate }

/** Changes the calendar. It is the one of the calendar app as well, so that needs a connection. */
export const useEventCommands = () => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const { connection } = useMemoState()

    const describe = (error: unknown) => {
        const refused = refusalSchema.safeParse(isApiError(error) ? error.details : undefined)
        const field = REFUSED_FIELDS.find((name) => refused.data?.fields.some(({ path }) => path === name))
        if (field !== undefined) return t(`event.refused.${field}`)
        return t(connection === 'online' ? 'event.failed' : 'event.failedOffline')
    }

    /** Resolves once the screen has the change. */
    const carryOut = async <Result>(task: () => Promise<Result>): Promise<Result | null> => {
        try {
            const result = await task()
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.CALENDAR }),
                queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_MEMO.CONNECTIONS }),
            ])
            return result
        } catch (error) {
            toast.error(describe(error))
            return null
        }
    }

    return {
        /** Whether the calendar can be changed now. */
        isReachable: connection === 'online',
        /** Resolves to the new event, or to `null` when it did not work. */
        create: (values: CalendarEventFormValues) => carryOut(() => createEvent(values)),
        /** Resolves to the event as it is now. One time of an event that repeats becomes an event of its own. */
        change: (event: CalendarOccurrence, changes: CalendarEventChanges, scope: RecurrenceScope): Promise<CalendarEvent | null> =>
            carryOut(() => updateEvent(event.id, changes, createTarget(event, scope))),
        remove: async (event: CalendarOccurrence, scope: RecurrenceScope) =>
            (await carryOut(async () => {
                await deleteEvent(event.id, createTarget(event, scope))
                return true
            })) === true,
    }
}
