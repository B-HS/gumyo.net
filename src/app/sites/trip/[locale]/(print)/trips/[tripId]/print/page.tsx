import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripDetailForUser } from '@entities/trip/trip/trip.access'
import { findTripUserState } from '@entities/trip/user-state/user-state.repository'
import { TripPrintDocument } from '@features/trip/trip-print/trip-print-document'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

type TripPrintPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]/print'>

export const generateMetadata = async ({ params }: TripPrintPageProps) => {
    const { tripId } = await params
    const t = await getTranslations('metadata.tripDetail')
    const session = await getServerSession()
    const trip = session ? (await getTripDetailForUser(tripId, session.user.id, 'view')).detail : null
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: `/trips/${encodeURIComponent(tripId)}/print`,
        title: trip?.title ?? t('fallbackTitle'),
        robots: NO_INDEX_ROBOTS,
    })
}

const TripPrintPage: FC<TripPrintPageProps> = async ({ params }) => {
    const { tripId } = await params
    const user = await requireUser()
    const { detail } = await getTripDetailForUser(tripId, user.id, 'view')
    if (!detail) notFound()
    const viewerState = await findTripUserState(tripId, user.id)

    return <TripPrintDocument trip={detail} backHref={`/trips/${encodeURIComponent(tripId)}`} viewerState={viewerState} />
}

export default TripPrintPage
