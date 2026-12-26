import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { getPublicTrip } from '@entities/trip/trip/trip-explore.server'
import { prefetchTripLike } from '@entities/trip/trip/trip.prefetch'
import { createTripJsonLd } from '@features/trip/json-ld/trip-json-ld'
import { TripPublicSummary } from '@features/trip/public-summary/trip-public-summary'
import { OG_IMAGE_SIZE } from '@shared/lib/og/og-image-size.constant'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getAbsoluteUrl, getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { getQueryClient } from '@shared/query/query-client'
import { getSiteOrigin } from '@shared/server/site-origin'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { PublicTripActions } from '@widgets/trip/shared-trip/public-trip-actions'
import { TripViewerWidget } from '@widgets/trip/trip-viewer/trip-viewer-widget'

type SharedTripPageProps = PageProps<'/sites/trip/[locale]/s/[slug]'>

const getSharePath = (slug: string) => `/s/${encodeURIComponent(slug)}`

const createShareImage = (slug: string, { title, updatedAt }: { title: string; updatedAt: string }) => ({
    ...OG_IMAGE_SIZE.card,
    url: getAbsoluteUrl('trip', `/og/trip/${encodeURIComponent(slug)}?v=${encodeURIComponent(updatedAt)}`, { origin: getSiteOrigin('trip') }),
    alt: title,
    type: 'image/png',
})

export const generateMetadata = async ({ params }: Pick<SharedTripPageProps, 'params'>) => {
    const [{ slug }, locale, t] = await Promise.all([params, getLocale(), getTranslations('metadata')])
    const page = { locale, path: getSharePath(slug) }
    const trip = await getPublicTrip(slug)
    if (!trip?.isPublic) return createPageMetadata('trip', { ...page, title: t('sharedTripNotFound.title'), robots: NO_INDEX_ROBOTS })

    const { title, destination, periodNote } = trip
    const description = periodNote
        ? t('tripDetail.descriptionWithPeriod', { destination, periodNote })
        : t('tripDetail.descriptionDefault', { destination })
    return createPageMetadata('trip', { ...page, title, description, image: createShareImage(slug, trip), openGraph: { type: 'article' } })
}

const SharedTripPage: FC<SharedTripPageProps> = async ({ params }) => {
    const [{ slug }, locale] = await Promise.all([params, getLocale()])
    const trip = await getPublicTrip(slug)
    if (!trip?.isPublic) notFound()

    const queryClient = getQueryClient()
    const [session, { storageBaseUrl }] = await Promise.all([getServerSession(), getTripCapabilities(), prefetchTripLike(queryClient, trip.id)])

    const sharePath = getSharePath(slug)
    const shareUrl = getLocalizedUrl('trip', sharePath, { locale, origin: getSiteOrigin('trip') })

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <JsonLdScript graph={createTripJsonLd(trip, shareUrl)} />
            <TripViewerWidget mode='public' initialTrip={trip} printHref={`${sharePath}/print`} storageBaseUrl={storageBaseUrl}>
                <PublicTripActions trip={trip} sharePath={sharePath} shareUrl={shareUrl} isSignedIn={session !== null} />
                <div className='border-b border-border'>
                    <TripPublicSummary trip={trip} />
                </div>
            </TripViewerWidget>
        </HydrationBoundary>
    )
}

export default SharedTripPage
