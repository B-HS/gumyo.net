import 'server-only'
import { revalidateTag } from 'next/cache'
import { findTripShareSlug } from '@entities/trip/trip/trip-share.repository'
import { tripShareTag } from '@entities/trip/trip/trip.cache'
import { revalidateSitePath } from '@shared/server/revalidate-site-path'

const SHARE_PAGES = ['/[locale]/(shell)/s/[slug]', '/[locale]/(print)/s/[slug]/print']

/** Drops the public copy of a trip. Works in a Server Action and in a route handler. The next visitor waits for the new one instead of getting the old one. */
export const expireShare = (slug: string | null) => {
    if (slug === null) return
    revalidateTag(tripShareTag(slug), { expire: 0 })
    for (const page of SHARE_PAGES) revalidateSitePath('trip', page, 'page')
}

export const expireTrip = async (tripId: string) => {
    expireShare(await findTripShareSlug(tripId))
}
