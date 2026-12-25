import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { hasWaitingInvite } from '@entities/trip/auth/accept-invites'
import { isEmailVerificationEnabled } from '@entities/trip/auth/email-verification'
import { requireUser } from '@entities/trip/auth/session.server'
import { prefetchTripList } from '@entities/trip/trip/trip.prefetch'
import { WaitingInviteNotice } from '@features/trip/trip-list/waiting-invite-notice'
import { readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { getEnv } from '@shared/trip/server/env'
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
    const queryClient = getQueryClient()
    const [isInviteWaiting] = await Promise.all([hasWaitingInvite(user), prefetchTripList(queryClient, user.id)])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripListWidget
                userId={user.id}
                initialRoute={readFirstParam(route) ?? null}
                notice={isInviteWaiting ? <WaitingInviteNotice canVerify={isEmailVerificationEnabled(getEnv())} /> : null}
            />
        </HydrationBoundary>
    )
}

export default TripsPage
