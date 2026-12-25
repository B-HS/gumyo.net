import { getPublicTrip } from '@entities/trip/trip/trip.cache'
import { TripOgCard } from '@features/trip/og/trip-og-card'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'

const FALLBACK_CACHE_CONTROL = 'public, s-maxage=60'

const readTrip = async (slug: string) => {
    try {
        return await getPublicTrip(slug)
    } catch {
        return null
    }
}

export const GET = async (_request: Request, { params }: RouteContext<'/sites/trip/og/trip/[slug]'>) => {
    const { slug } = await params
    const trip = await readTrip(slug)

    return createOgImageResponse(<TripOgCard trip={trip} />, trip === null ? { cacheControl: FALLBACK_CACHE_CONTROL } : {})
}
