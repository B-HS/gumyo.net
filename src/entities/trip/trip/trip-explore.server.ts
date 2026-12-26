import 'server-only'
import { cache } from 'react'
import { publicTripCardPageSchema, publicTripSchema } from '@entities/trip/trip/trip.schema'
import { sharedSlugSchema } from '@entities/trip/trip/trip.validate'
import type { ExploreSort } from '@shared/trip/constants/community'
import { readCachedTripApi, readPublicTripApi, readPublicTripApiOrNull } from '@shared/trip/server/hub'

const EXPLORE_PATH = '/explore'
const LLMS_REVALIDATE_SECONDS = 3600
const RECENT_SORT: ExploreSort = 'recent'

/** Reads a shared trip, once per render. Resolves to `null` when there is none or when it is not public. */
export const getPublicTrip = cache(async (slug: string) =>
    sharedSlugSchema.safeParse(slug).success ? readPublicTripApiOrNull(`/shared/${encodeURIComponent(slug)}`, publicTripSchema) : null,
)

export const readPublicTripPage = ({ sort, page }: { sort: ExploreSort; page: number }) =>
    readPublicTripApi(EXPLORE_PATH, publicTripCardPageSchema, { sort, page })

/** Reads the first page of the public trips for `llms.txt`. */
export const readTripsForLlms = async () => {
    const { items } = await readCachedTripApi(EXPLORE_PATH, publicTripCardPageSchema, {
        revalidate: LLMS_REVALIDATE_SECONDS,
        query: { sort: RECENT_SORT },
    })
    return items
}
