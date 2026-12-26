import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { prefetchTripMembers } from '@entities/trip/trip/trip.prefetch'
import { canEdit, canManage } from '@entities/trip/trip/trip.role'
import { getTripDetail } from '@entities/trip/trip/trip.server'
import { redirect } from '@shared/i18n/navigation'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { TRIP_EDITOR_TABS } from '@widgets/trip/trip-editor/trip-editor-tabs'
import { TripEditorWidget } from '@widgets/trip/trip-editor/trip-editor-widget'

type TripEditPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]/edit'>

const getTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const generateMetadata = async ({ params }: TripEditPageProps) => {
    const [{ tripId }, locale, t, session] = await Promise.all([params, getLocale(), getTranslations('metadata'), getServerSession()])
    const page = { locale, path: `${getTripPath(tripId)}/edit`, robots: NO_INDEX_ROBOTS }
    if (!session) return createPageMetadata('trip', { ...page, title: t('tripEdit.title') })

    const detail = await getTripDetail(tripId)
    const title = detail !== null && canEdit(detail.viewerRole) ? t('tripEdit.titleWithTrip', { title: detail.title }) : t('notFound.title')
    return createPageMetadata('trip', { ...page, title })
}

const TripEditPage: FC<TripEditPageProps> = async ({ params }) => {
    const [{ tripId }] = await Promise.all([params, requireUser()])
    const detail = await getTripDetail(tripId)
    if (detail === null) notFound()
    if (!canEdit(detail.viewerRole)) return redirect({ href: getTripPath(tripId), locale: await getLocale() })

    const queryClient = getQueryClient()
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.DETAIL(tripId), detail)
    const [{ uploads: isUploadEnabled }] = await Promise.all([
        getTripCapabilities(),
        canManage(detail.viewerRole) ? prefetchTripMembers(queryClient, tripId) : null,
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripEditorWidget tripId={tripId} isUploadEnabled={isUploadEnabled} tabs={TRIP_EDITOR_TABS} />
        </HydrationBoundary>
    )
}

export default TripEditPage
