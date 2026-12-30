import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const calendarUseSchema = z.object({
    state: z.enum(['on', 'off', 'ask']),
    /** Where the clocks of the events are. */
    timeZone: z.string(),
})

/** Whether the calendar shows up among the memos. With `ask` the user has never had an event, so the app asks first. */
export type CalendarUse = z.output<typeof calendarUseSchema>

const useSchema = createApiDataSchema(calendarUseSchema)

export const readCalendarUse = (signal?: AbortSignal) => clientFetch(createHubUrl('/api/memo/calendar'), useSchema, { signal })
