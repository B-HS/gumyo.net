import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { redirect } from 'next/navigation'
import { type FC, Suspense } from 'react'
import { requireHubUser } from '@entities/auth/require-viewer.server'
import { getHubSession } from '@entities/auth/session.server'
import { calendarEventsQueryOptions, calendarGroupsQueryOptions } from '@entities/hub-calendar/hub-calendar.query'
import { CalendarLoading } from '@features/calendar/calendar-loading/calendar-loading'
import { getMonthGridRange } from '@features/calendar/month-grid/month-grid'
import { isApiError } from '@shared/api/api-error'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { CALENDAR_OG_IMAGE } from '@shared/calendar/constants/og-image'
import { CALENDAR_DESCRIPTION } from '@shared/calendar/constants/site-description'
import { getTodayDateOnly } from '@shared/lib/date-only'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { createLoginHref } from '@shared/lib/login-path'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { CalendarProvider } from '@widgets/calendar/calendar-provider/calendar-provider'
import { CalendarScreen } from '@widgets/calendar/calendar-screen/calendar-screen'

const CALENDAR_PATH = '/calendar'

export const metadata = createPageMetadata('calendar', {
    path: CALENDAR_PATH,
    title: '캘린더',
    description: CALENDAR_DESCRIPTION,
    image: CALENDAR_OG_IMAGE,
    robots: NO_INDEX_ROBOTS,
})

const readFirstScreen = async (today: string) => {
    const queryClient = getQueryClient()
    try {
        await Promise.all([
            queryClient.fetchQuery(calendarEventsQueryOptions(getMonthGridRange(today), fetchAsViewer)),
            queryClient.fetchQuery(calendarGroupsQueryOptions(fetchAsViewer)),
        ])
    } catch (error) {
        if (isApiError(error) && error.code === 'UNAUTHORIZED') redirect(createLoginHref(CALENDAR_PATH))
        throw error
    }
    return dehydrate(queryClient)
}

const CalendarContent: FC<{ today: string }> = async ({ today }) => (
    <HydrationBoundary state={await readFirstScreen(today)}>
        <CalendarProvider today={today}>
            <CalendarScreen />
        </CalendarProvider>
    </HydrationBoundary>
)

const CalendarPage: FC = async () => {
    await requireHubUser({ nextPath: CALENDAR_PATH })
    const session = await getHubSession()
    const today = getTodayDateOnly(session?.timezone ?? KST_TIME_ZONE)

    return (
        <Suspense fallback={<CalendarLoading />}>
            <CalendarContent today={today} />
        </Suspense>
    )
}

export default CalendarPage
