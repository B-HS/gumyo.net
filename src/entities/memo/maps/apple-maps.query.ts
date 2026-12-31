import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import type { AppleMaps, ApplePlace } from '@entities/memo/maps/apple-maps.type'
import { loadAppleMaps } from '@entities/memo/maps/load-apple-maps'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FOUND_COUNT = 5
const TIMEOUT_MS = 10_000

/** Without a token the hub has none yet. */
const tokenSchema = createApiDataSchema(z.object({ token: z.string().nullable() }))

const readToken = async (signal: AbortSignal) => {
    const { token } = await clientFetch(createHubUrl('/api/memo/maps/token'), tokenSchema, { signal })
    return token
}

/** The maps of Apple, which the hub only opens for admins. `null` where the user gets none. */
export const appleMapsQueryOptions = (locale: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.APPLE_MAPS,
        queryFn: async ({ client, signal }): Promise<AppleMaps | null> => {
            const token = await readToken(signal)
            if (token === null) return null
            return loadAppleMaps({ token, language: locale, onRefuse: () => client.setQueryData(MEMO_QUERY_KEY.APPLE_MAPS, null) })
        },
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
        structuralSharing: false,
        retry: false,
    })

/** What Apple Maps knows of a place. It stays in memory only, because none of it but the id may be stored. */
export type FoundPlace = { id: string; name: string; address: string; latitude: number; longitude: number }

const limitTime = (signal: AbortSignal) => AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])

/** A place without an id cannot be kept, and one without a position cannot be shown. */
const readFoundPlace = ({ id, name, formattedAddress, coordinate }: ApplePlace): FoundPlace | null =>
    id === null || coordinate === null
        ? null
        : { id, name: name ?? '', address: formattedAddress ?? '', latitude: coordinate.latitude, longitude: coordinate.longitude }

/** Looks for places by name, once for every name. */
export const placeSearchQueryOptions = (maps: AppleMaps | null, name: string, locale: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.PLACES_CALLED(name, locale),
        queryFn: async ({ client, signal }): Promise<readonly FoundPlace[]> => {
            if (maps === null) return []
            const search = new maps.Search({ language: locale, getsUserLocation: false })
            const { places } = await search.search(name, { signal: limitTime(signal) })
            const found = places.flatMap((place) => readFoundPlace(place) ?? []).slice(0, FOUND_COUNT)
            found.forEach((place) => client.setQueryData(MEMO_QUERY_KEY.PLACE(place.id, locale), place))
            return found
        },
        enabled: maps !== null && name !== '',
        staleTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    })

/** Looks a place up that is only known by its id, once until the app is opened again. */
export const foundPlaceQueryOptions = (maps: AppleMaps | null, placeId: string, locale: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.PLACE(placeId, locale),
        queryFn: async ({ signal }): Promise<FoundPlace> => {
            if (maps === null) throw new Error('There are no maps to look a place up in')
            const place = readFoundPlace(await new maps.PlaceLookup({ language: locale }).getPlace(placeId, { signal: limitTime(signal) }))
            if (place === null) throw new Error('Apple Maps does not say where the place is')
            return { ...place, id: placeId }
        },
        enabled: maps !== null,
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    })
