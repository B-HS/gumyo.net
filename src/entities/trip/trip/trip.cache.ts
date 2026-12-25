import 'server-only'
import { unstable_cache } from 'next/cache'
import { findPublicTripBySlug } from '@entities/trip/trip/trip.repository'
import { PUBLIC_TRIP_CACHE_VERSION } from '@shared/trip/constants/cache'

const PUBLIC_TRIP_REVALIDATE_SECONDS = 60 * 60

export const tripShareTag = (slug: string) => `trip:share:${slug}`

export const getPublicTrip = (slug: string) =>
    unstable_cache(() => findPublicTripBySlug(slug), ['public-trip', PUBLIC_TRIP_CACHE_VERSION, slug], {
        tags: [tripShareTag(slug)],
        revalidate: PUBLIC_TRIP_REVALIDATE_SECONDS,
    })()
