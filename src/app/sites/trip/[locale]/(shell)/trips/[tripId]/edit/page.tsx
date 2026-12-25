import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripDetailForUser } from '@entities/trip/trip/trip.access'
import { prefetchTripMembers } from '@entities/trip/trip/trip.prefetch'
import { canManage } from '@entities/trip/trip/trip.role'
import { redirect } from '@shared/i18n/navigation'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { isStorageConfigured } from '@shared/trip/server/storage'
import { TRIP_EDITOR_TABS } from '@widgets/trip/trip-editor/trip-editor-tabs'
import { TripEditorWidget } from '@widgets/trip/trip-editor/trip-editor-widget'

type TripEditPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]/edit'>

const getTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const generateMetadata = async ({ params }: TripEditPageProps) => {
    const [{ tripId }, locale, t, session] = await Promise.all([params, getLocale(), getTranslations('metadata'), getServerSession()])
    const page = { locale, path: `${getTripPath(tripId)}/edit`, robots: NO_INDEX_ROBOTS }
    if (!session) return createPageMetadata('trip', { ...page, title: t('tripEdit.title') })

    const { detail } = await getTripDetailForUser(tripId, session.user.id, 'edit')
    const title = detail ? t('tripEdit.titleWithTrip', { title: detail.title }) : t('notFound.title')
    return createPageMetadata('trip', { ...page, title })
}

const TripEditPage: FC<TripEditPageProps> = async ({ params }) => {
    const [{ tripId }, { id: userId }] = await Promise.all([params, requireUser()])
    const { role, detail } = await getTripDetailForUser(tripId, userId, 'edit')
    if (role === 'viewer') return redirect({ href: getTripPath(tripId), locale: await getLocale() })
    if (!detail) notFound()

    const queryClient = getQueryClient()
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.DETAIL(tripId), detail)
    if (canManage(role)) await prefetchTripMembers(queryClient, tripId)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TripEditorWidget tripId={tripId} isUploadEnabled={isStorageConfigured()} tabs={TRIP_EDITOR_TABS} />
        </HydrationBoundary>
    )
}

export default TripEditPage
