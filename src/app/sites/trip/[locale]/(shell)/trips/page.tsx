import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { requireUser } from '@entities/trip/auth/session.server'
import { prefetchTripList } from '@entities/trip/trip/trip.prefetch'
import { acceptInvites, hasWaitingInvite } from '@entities/trip/trip/trip.server'
import { WaitingInviteNotice } from '@features/trip/trip-list/waiting-invite-notice'
import { readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TripListWidget } from '@widgets/trip/trip-list/trip-list-widget'

type TripsPageProps = PageProps<'/sites/trip/[locale]/trips'>

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.trips')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: TRIPS_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const TripsPage: FC<TripsPageProps> = async ({ searchParams }) => {
    const [user, { route }] = await Promise.all([requireUser(), searchParams])
    await acceptInvites()

    const queryClient = getQueryClient()
    const [isInviteWaiting] = await Promise.all([hasWaitingInvite(), prefetchTripList(queryClient)])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripListWidget userId={user.id} initialRoute={readFirstParam(route) ?? null} notice={isInviteWaiting ? <WaitingInviteNotice /> : null} />
        </HydrationBoundary>
    )
}

export default TripsPage
