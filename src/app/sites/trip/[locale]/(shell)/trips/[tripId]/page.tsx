import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { readAiKeys } from '@entities/trip/ai/ai.server'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { prefetchTripDetail } from '@entities/trip/trip/trip.prefetch'
import { getTripDetail } from '@entities/trip/trip/trip.server'
import { ApiError } from '@shared/api/api-error'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { TripViewerWidget } from '@widgets/trip/trip-viewer/trip-viewer-widget'

type TripPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]'>

const getTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const generateMetadata = async ({ params }: TripPageProps) => {
    const [{ tripId }, locale, t, session] = await Promise.all([params, getLocale(), getTranslations('metadata'), getServerSession()])
    const page = { locale, path: getTripPath(tripId), robots: NO_INDEX_ROBOTS }
    if (!session) return createPageMetadata('trip', { ...page, title: t('tripDetail.fallbackTitle') })

    const detail = await getTripDetail(tripId)
    if (!detail) return createPageMetadata('trip', { ...page, title: t('notFound.title') })

    const { title, destination, periodNote } = detail
    const description = periodNote
        ? t('tripDetail.descriptionWithPeriod', { destination, periodNote })
        : t('tripDetail.descriptionDefault', { destination })
    return createPageMetadata('trip', { ...page, title, description })
}

const TripPage: FC<TripPageProps> = async ({ params }) => {
    const [{ tripId }] = await Promise.all([params, requireUser()])
    const queryClient = getQueryClient()
    await prefetchTripDetail(queryClient, tripId)
    const error = queryClient.getQueryState(TRIP_QUERY_KEY.TRIP.DETAIL(tripId))?.error
    if (error instanceof ApiError && error.code === 'NOT_FOUND') notFound()

    const { ai: isAiEnabled, storageBaseUrl } = await getTripCapabilities()
    const aiKeys = isAiEnabled ? await readAiKeys() : []

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripViewerWidget
                mode='member'
                tripId={tripId}
                printHref={`${getTripPath(tripId)}/print`}
                storageBaseUrl={storageBaseUrl}
                isAiEnabled={isAiEnabled}
                configuredProviders={aiKeys.map(({ provider }) => provider)}
            />
        </HydrationBoundary>
    )
}

export default TripPage
