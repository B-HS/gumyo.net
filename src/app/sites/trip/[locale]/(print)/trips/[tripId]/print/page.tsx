import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { getTripDetail } from '@entities/trip/trip/trip.server'
import { readTripUserState } from '@entities/trip/user-state/user-state.server'
import { TripPrintDocument } from '@features/trip/trip-print/trip-print-document'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

type TripPrintPageProps = PageProps<'/sites/trip/[locale]/trips/[tripId]/print'>

export const generateMetadata = async ({ params }: TripPrintPageProps) => {
    const { tripId } = await params
    const t = await getTranslations('metadata.tripDetail')
    const session = await getServerSession()
    const trip = session ? await getTripDetail(tripId) : null
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: `/trips/${encodeURIComponent(tripId)}/print`,
        title: trip?.title ?? t('fallbackTitle'),
        robots: NO_INDEX_ROBOTS,
    })
}

const TripPrintPage: FC<TripPrintPageProps> = async ({ params }) => {
    const { tripId } = await params
    await requireUser()
    const detail = await getTripDetail(tripId)
    if (detail === null) notFound()
    const viewerState = await readTripUserState(tripId)

    return <TripPrintDocument trip={detail} backHref={`/trips/${encodeURIComponent(tripId)}`} viewerState={viewerState} />
}

export default TripPrintPage
