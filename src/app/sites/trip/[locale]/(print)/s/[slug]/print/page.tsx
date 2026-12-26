import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getPublicTrip } from '@entities/trip/trip/trip-explore.server'
import { TripPrintDocument } from '@features/trip/trip-print/trip-print-document'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

type SharedTripPrintPageProps = PageProps<'/sites/trip/[locale]/s/[slug]/print'>

export const generateMetadata = async ({ params }: SharedTripPrintPageProps) => {
    const { slug } = await params
    const t = await getTranslations('metadata.tripDetail')
    const trip = await getPublicTrip(slug)
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: `/s/${encodeURIComponent(slug)}/print`,
        title: trip?.title ?? t('fallbackTitle'),
        robots: NO_INDEX_ROBOTS,
    })
}

const SharedTripPrintPage: FC<SharedTripPrintPageProps> = async ({ params }) => {
    const { slug } = await params
    const trip = await getPublicTrip(slug)
    if (!trip?.isPublic) notFound()

    return <TripPrintDocument trip={trip} backHref={`/s/${encodeURIComponent(slug)}`} />
}

export default SharedTripPrintPage
