import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { listAiKeys } from '@entities/trip/ai/ai-key.repository'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripDetailForUser } from '@entities/trip/trip/trip.access'
import { prefetchTripDetail } from '@entities/trip/trip/trip.prefetch'
import { ApiError } from '@shared/api/api-error'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { isAiCapabilityEnabled } from '@shared/trip/server/ai-capabilities'
import { getEnv } from '@shared/trip/server/env'
import { TripViewerWidget } from '@widgets/trip/trip-viewer/trip-viewer-widget'

type TripPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]'>

const getTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const generateMetadata = async ({ params }: TripPageProps) => {
    const [{ tripId }, locale, t, session] = await Promise.all([params, getLocale(), getTranslations('metadata'), getServerSession()])
    const page = { locale, path: getTripPath(tripId), robots: NO_INDEX_ROBOTS }
    if (!session) return createPageMetadata('trip', { ...page, title: t('tripDetail.fallbackTitle') })

    const { detail } = await getTripDetailForUser(tripId, session.user.id, 'view')
    if (!detail) return createPageMetadata('trip', { ...page, title: t('notFound.title') })

    const { title, destination, periodNote } = detail
    const description = periodNote
        ? t('tripDetail.descriptionWithPeriod', { destination, periodNote })
        : t('tripDetail.descriptionDefault', { destination })
    return createPageMetadata('trip', { ...page, title, description })
}

const TripPage: FC<TripPageProps> = async ({ params }) => {
    const [{ tripId }, { id: userId }] = await Promise.all([params, requireUser()])
    const queryClient = getQueryClient()
    await prefetchTripDetail(queryClient, tripId, userId)
    const error = queryClient.getQueryState(TRIP_QUERY_KEY.TRIP.DETAIL(tripId))?.error
    if (error instanceof ApiError && error.code === 'NOT_FOUND') notFound()

    const isAiEnabled = isAiCapabilityEnabled()
    const aiKeys = isAiEnabled ? await listAiKeys(userId) : []

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripViewerWidget
                mode='member'
                tripId={tripId}
                printHref={`${getTripPath(tripId)}/print`}
                storageBaseUrl={getEnv().R2_PUBLIC_BASE_URL ?? null}
                isAiEnabled={isAiEnabled}
                configuredProviders={aiKeys.map(({ provider }) => provider)}
            />
        </HydrationBoundary>
    )
}

export default TripPage
